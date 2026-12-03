"use client"

/**
 * /roles/view?id=<uuid> — one role: its permissions (editable) and the people who have it.
 *
 * GET /roles/{id}, GET /permissions (the catalogue), GET /users?role_id= (members, with arki.identity.user.read).
 * Saving permissions sends the difference: POST /roles/{id}/permissions/assign {keys} for added ones and
 * POST /roles/{id}/permissions/remove {keys} for removed ones (arki.identity.role-permission.assign).
 *
 * Rules mirrored from the backend so the screen never offers what the API would refuse:
 * - system roles (Super Admin): permissions are managed by the backend → read-only here (SYSTEM_ROLE);
 * - you cannot grant a permission you do not have yourself → those are locked (PRIVILEGE_ESCALATION);
 * - a role can be deleted only when nobody has it and it is not a system role (ROLE_IN_USE, SYSTEM_ROLE).
 */

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, CheckCircle2, Info, Loader2, Lock, Pencil, Search, Trash2 } from "lucide-react"

import { RoleForm } from "@/components/console/access/role-form"
import { useCrumb } from "@/components/console/breadcrumbs"
import { Empty, PageHeader, Panel, SkelRows } from "@/components/console/ui"
import { api, ApiError, type Page, type Permission, type Role, type User } from "@/lib/api"
import { ACCESS_PERMS, actionLabel, groupPermissions, moduleLabel, resourceLabel } from "@/lib/access"
import { initials, useAuth } from "@/lib/auth"
import { useApi } from "@/lib/use-api"

export function RoleDetail() {
  const params = useSearchParams()
  const router = useRouter()
  const id = params.get("id")
  const justCreated = params.get("created") === "1"
  const { can, user: me, reload: reloadMe } = useAuth()

  const role = useApi<Role>(id ? `/roles/${id}` : null)
  const catalogue = useApi<Permission[]>("/permissions")
  const members = useApi<Page<User>>(id && can(ACCESS_PERMS.userRead) ? "/users" : null, {
    role_id: id,
    page_size: 50,
  })
  useCrumb(role.data?.name)

  const [draft, setDraft] = useState<Set<string> | null>(null)
  const [filter, setFilter] = useState("")
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const groups = useMemo(() => groupPermissions(catalogue.data ?? []), [catalogue.data])

  if (!id) return <Empty title="No role selected" text={<Link href="/roles">Back to roles</Link>} />
  if (role.loading && !role.data) {
    return (
      <section className="ax-card">
        <SkelRows rows={6} h={24} />
      </section>
    )
  }
  if (role.error || !role.data) {
    const notFound = role.error?.status === 404 || role.error?.status === 422
    return (
      <section className="ax-card">
        <Empty
          title={notFound ? "Role not found" : "Could not load this role"}
          text={notFound ? "It may have been deleted." : role.error?.message}
          action={
            <Link className="ax-btn ghost" href="/roles">
              <ArrowLeft /> All roles
            </Link>
          }
        />
      </section>
    )
  }

  const r = role.data
  const saved = new Set(r.permission_keys)
  const current = draft ?? saved
  const added = [...current].filter((k) => !saved.has(k))
  const removed = [...saved].filter((k) => !current.has(k))
  const dirty = added.length + removed.length > 0
  const editable = !r.is_system && can(ACCESS_PERMS.assign)
  const myKeys = new Set(me?.permissions ?? [])
  const iHaveThisRole = !!me?.roles.some((x) => x.id === r.id)
  const needle = filter.trim().toLowerCase()

  /** Locked = cannot be ticked: you lack it yourself (the backend would answer PRIVILEGE_ESCALATION). */
  const locked = (key: string) => !current.has(key) && !myKeys.has(key)

  function toggle(key: string) {
    if (!editable || locked(key)) return
    const next = new Set(current)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setDraft(next)
    setNotice(null)
  }

  function setMany(keys: string[], on: boolean) {
    if (!editable) return
    const next = new Set(current)
    for (const k of keys) {
      if (on && !myKeys.has(k)) continue
      if (on) next.add(k)
      else next.delete(k)
    }
    setDraft(next)
    setNotice(null)
  }

  async function save() {
    setSaving(true)
    setError(null)
    try {
      if (added.length) await api(`/roles/${r.id}/permissions/assign`, { method: "POST", body: { keys: added } })
      if (removed.length) await api(`/roles/${r.id}/permissions/remove`, { method: "POST", body: { keys: removed } })
      setDraft(null)
      setNotice(
        `Saved: ${added.length} added, ${removed.length} removed. ${r.user_count} ${
          r.user_count === 1 ? "person gets" : "people get"
        } the change on their next request.`,
      )
      role.reload()
      if (iHaveThisRole) void reloadMe()
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "PRIVILEGE_ESCALATION"
          ? "You cannot grant permissions you do not have yourself."
          : err instanceof ApiError
            ? err.message
            : "Something went wrong.",
      )
      role.reload() // the assign may have succeeded before the remove failed
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete the role "${r.name}"? This cannot be undone.`)) return
    setError(null)
    try {
      await api(`/roles/${r.id}`, { method: "DELETE" })
      router.replace("/roles")
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "ROLE_IN_USE"
          ? "Remove this role from everyone who has it first."
          : err instanceof ApiError
            ? err.message
            : "Something went wrong.",
      )
    }
  }

  const deleteBlocked = r.is_system
    ? "System roles cannot be deleted"
    : r.user_count > 0
      ? `${r.user_count} ${r.user_count === 1 ? "person has" : "people have"} this role`
      : null

  return (
    <>
      <Link href="/roles" className="ax-back-link">
        <ArrowLeft /> All roles
      </Link>

      <PageHeader
        eyebrow={r.is_system ? "System role" : "Role"}
        title={
          <span className="ax-title-row">
            {r.name}
            {r.is_default && <span className="ax-badge plain blue">default for new accounts</span>}
          </span>
        }
        sub={r.description || "No description yet."}
        actions={
          <>
            {can(ACCESS_PERMS.roleDelete) && (
              <button
                type="button"
                className="ax-btn ghost"
                onClick={remove}
                disabled={!!deleteBlocked}
                title={deleteBlocked ?? undefined}
              >
                <Trash2 /> Delete
              </button>
            )}
            {can(ACCESS_PERMS.roleUpdate) && (
              <button type="button" className="ax-btn ghost" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </button>
            )}
          </>
        }
      />

      {justCreated && !dirty && r.permission_keys.length === 0 && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 />
          <span>Role created. Now tick what people with this role may do, then save.</span>
        </div>
      )}
      {notice && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}
      {r.is_system && (
        <div className="ax-notice info" role="note" style={{ marginBottom: 18 }}>
          <Info />
          <span>
            This is a built-in role. Its permissions are kept up to date by the system (Super Admin always has every
            permission), so they cannot be changed here.
          </span>
        </div>
      )}

      <div className="ax-grid detail">
        <div className="ax-stack">
          <Panel
            title="Permissions"
            sub={`${current.size} of ${catalogue.data?.length ?? "…"} allowed`}
            action={
              <div className="ax-search compact">
                <Search aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter permissions"
                />
              </div>
            }
          >
            {catalogue.loading && !catalogue.data ? (
              <SkelRows rows={6} h={28} />
            ) : catalogue.error ? (
              <Empty title="Could not load the permission list" text={catalogue.error.message} />
            ) : (
              <div className="ax-perms">
                {groups.map((g) => {
                  const resources = g.resources.filter(
                    (res) =>
                      !needle ||
                      moduleLabel(g.module).toLowerCase().includes(needle) ||
                      resourceLabel(res.resource).toLowerCase().includes(needle) ||
                      res.permissions.some((p) => p.key.includes(needle)),
                  )
                  if (!resources.length) return null
                  const keys = g.resources.flatMap((res) => res.permissions.map((p) => p.key))
                  const onCount = keys.filter((k) => current.has(k)).length
                  return (
                    <section key={g.module} className="ax-perm-group">
                      <header>
                        <h3>{moduleLabel(g.module)}</h3>
                        <span className="ax-perm-count">
                          {onCount}/{keys.length}
                        </span>
                        {editable && (
                          <span className="ax-perm-bulk">
                            <button type="button" onClick={() => setMany(keys, true)}>
                              All
                            </button>
                            <button type="button" onClick={() => setMany(keys, false)}>
                              None
                            </button>
                          </span>
                        )}
                      </header>
                      {resources.map((res) => (
                        <div key={res.resource} className="ax-perm-row">
                          <span className="ax-perm-resource">{resourceLabel(res.resource)}</span>
                          <div className="ax-perm-actions">
                            {res.permissions.map((p) => {
                              const on = current.has(p.key)
                              const isLocked = editable && locked(p.key)
                              const changed = on !== saved.has(p.key)
                              return (
                                <button
                                  key={p.key}
                                  type="button"
                                  role="switch"
                                  aria-checked={on}
                                  aria-label={`${actionLabel(p.action)} ${resourceLabel(res.resource)}`}
                                  className={
                                    "ax-perm" +
                                    (on ? " on" : "") +
                                    (changed ? " changed" : "") +
                                    (isLocked ? " locked" : "")
                                  }
                                  disabled={!editable || isLocked}
                                  title={isLocked ? "You do not have this permission, so you cannot grant it" : p.key}
                                  onClick={() => toggle(p.key)}
                                >
                                  {isLocked && <Lock />}
                                  {actionLabel(p.action)}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </section>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>

        <div className="ax-stack">
          <Panel title="People with this role" sub={`${r.user_count} ${r.user_count === 1 ? "person" : "people"}`}>
            {!can(ACCESS_PERMS.userRead) ? (
              <Empty title="Hidden" text="You need permission to view users to see who has this role." />
            ) : members.loading && !members.data ? (
              <SkelRows rows={3} h={30} />
            ) : members.data?.items.length ? (
              <ul className="ax-members">
                {members.data.items.map((u) => (
                  <li key={u.id}>
                    <Link href={`/users/view?id=${u.id}`}>
                      <span className={"ax-avatar sm" + (u.is_active ? "" : " off")}>{initials(u)}</span>
                      <span style={{ minWidth: 0 }}>
                        <strong>
                          {u.first_name} {u.last_name}
                        </strong>
                        <small>{u.email ?? u.phone}</small>
                      </span>
                    </Link>
                  </li>
                ))}
                {members.data.total > members.data.items.length && (
                  <li className="ax-cell-sub" style={{ padding: "10px 22px" }}>
                    <Link className="ax-link" href={`/users?role=${r.id}&type=all`}>
                      See all {members.data.total}
                    </Link>
                  </li>
                )}
              </ul>
            ) : (
              <Empty title="Nobody yet" text="Give this role to someone from their user page." />
            )}
          </Panel>
        </div>
      </div>

      {editable && dirty && (
        <div className="ax-savebar" role="region" aria-label="Unsaved permission changes">
          <span>
            <b>{added.length}</b> to add · <b>{removed.length}</b> to remove
          </span>
          <div className="ax-inline">
            <button type="button" className="ax-btn ghost sm" onClick={() => setDraft(null)} disabled={saving}>
              Discard
            </button>
            <button type="button" className="ax-btn sm" onClick={save} disabled={saving}>
              {saving && <Loader2 className="ax-spin" />} Save permissions
            </button>
          </div>
        </div>
      )}

      <RoleForm
        open={editing}
        role={r}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          setNotice("Role details saved.")
          role.reload()
          if (iHaveThisRole) void reloadMe()
        }}
      />
    </>
  )
}
