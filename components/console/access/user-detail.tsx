"use client"

/**
 * /users/view?id=<uuid> — one account.
 *
 * GET /users/{id}; roles: GET /roles + PUT /users/{id}/roles (arki.identity.role-permission.assign);
 * activate / deactivate / reset password: arki.identity.user.update; sign out everywhere:
 * POST /users/{id}/sessions/revoke (arki.identity.session.revoke); delete: DELETE /users/{id}
 * (arki.identity.user.delete); activity: GET /audit-logs?actor_id= (arki.identity.audit-log.read).
 *
 * The backend refuses to let you deactivate or delete yourself (CANNOT_CHANGE_SELF) or remove the last active
 * Super Admin (LAST_SUPER_ADMIN); the page explains those answers instead of showing a raw error.
 */

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Power,
  ShieldCheck,
  Trash2,
} from "lucide-react"

import { UserForm } from "@/components/console/access/user-form"
import { useCrumb } from "@/components/console/breadcrumbs"
import { Drawer, Empty, Field, PageHeader, Panel, SkelRows } from "@/components/console/ui"
import { api, ApiError, type AuditLog, type Page, type Role, type User } from "@/lib/api"
import { ACCESS_PERMS, passwordProblem, temporaryPassword } from "@/lib/access"
import { initials, useAuth } from "@/lib/auth"
import { describeAction, formatPhone, longDate, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

/** Backend error codes that need a human explanation on this page. */
function explain(err: unknown): string {
  if (!(err instanceof ApiError)) return "Something went wrong."
  switch (err.code) {
    case "CANNOT_CHANGE_SELF":
      return "You cannot do this to your own account. Ask another administrator."
    case "LAST_SUPER_ADMIN":
      return "This is the last active Super Admin. Give the Super Admin role to someone else first."
    case "PRIVILEGE_ESCALATION":
      return "You cannot give a role that has permissions you do not have yourself."
    case "PASSWORD_POLICY": {
      const rules = Array.isArray(err.details.rules) ? (err.details.rules as string[]) : []
      return rules.join(". ") || err.message
    }
    default:
      return err.message
  }
}

function Info({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="ax-info">
      <dt>
        {icon}
        {label}
      </dt>
      <dd>{children || <span className="ax-faint">—</span>}</dd>
    </div>
  )
}

export function UserDetail() {
  const params = useSearchParams()
  const router = useRouter()
  const id = params.get("id")
  const { can, user: me, reload: reloadMe } = useAuth()

  const user = useApi<User>(id ? `/users/${id}` : null)
  const roles = useApi<Role[]>(can(ACCESS_PERMS.roleRead) ? "/roles" : null)
  const activity = useApi<Page<AuditLog>>(id && can(ACCESS_PERMS.auditRead) ? "/audit-logs" : null, {
    actor_id: id,
    page_size: 8,
  })
  useCrumb(user.data ? `${user.data.first_name} ${user.data.last_name}` : null)

  const [editing, setEditing] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [resetDone, setResetDone] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [roleDraft, setRoleDraft] = useState<string[] | null>(null)

  if (!id) return <Empty title="No user selected" text={<Link href="/users">Back to the user list</Link>} />
  if (user.loading && !user.data) {
    return (
      <section className="ax-card">
        <SkelRows rows={6} h={24} />
      </section>
    )
  }
  if (user.error || !user.data) {
    const notFound = user.error?.status === 404 || user.error?.status === 422
    return (
      <section className="ax-card">
        <Empty
          title={notFound ? "User not found" : "Could not load this user"}
          text={notFound ? "The account may have been deleted." : user.error?.message}
          action={
            <Link className="ax-btn ghost" href="/users">
              <ArrowLeft /> All users
            </Link>
          }
        />
      </section>
    )
  }

  const u = user.data
  const isMe = u.id === me?.id
  const canUpdate = can(ACCESS_PERMS.userUpdate)
  const canAssign = can(ACCESS_PERMS.assign)
  const roleIds = roleDraft ?? u.roles.map((r) => r.id)
  const rolesChanged =
    roleDraft !== null &&
    [...roleDraft].sort().join() !==
      u.roles
        .map((r) => r.id)
        .sort()
        .join()

  /** Run one account action, then reload the user and show a short confirmation. */
  async function run(name: string, action: () => Promise<unknown>, done: string) {
    setBusy(name)
    setError(null)
    setNotice(null)
    try {
      await action()
      setNotice(done)
      user.reload()
      activity.reload()
      if (isMe) void reloadMe() // my own roles changed: refresh the menu
      return true
    } catch (err) {
      setError(explain(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  async function saveRoles() {
    const ok = await run(
      "roles",
      () => api(`/users/${u.id}/roles`, { method: "PUT", body: { role_ids: roleIds } }),
      "Roles saved. The new permissions apply from the user's next request.",
    )
    if (ok) setRoleDraft(null)
  }

  async function resetPassword() {
    const problem = passwordProblem(newPassword)
    if (problem) {
      setError(problem)
      return
    }
    const password = newPassword
    const ok = await run(
      "reset",
      () => api(`/users/${u.id}/password/reset`, { method: "POST", body: { new_password: password } }),
      "Password reset. The user was signed out everywhere and must choose a new password at next sign-in.",
    )
    if (ok) setResetDone(password)
  }

  async function remove() {
    if (!window.confirm(`Delete ${u.first_name} ${u.last_name}'s account? They will no longer be able to sign in.`))
      return
    setBusy("delete")
    setError(null)
    try {
      await api(`/users/${u.id}`, { method: "DELETE" })
      router.replace("/users")
    } catch (err) {
      setError(explain(err))
      setBusy(null)
    }
  }

  const status = !u.is_active ? (
    <span className="ax-badge inactive">deactivated</span>
  ) : u.must_change_password ? (
    <span className="ax-badge lead">waiting for own password</span>
  ) : (
    <span className="ax-badge active">active</span>
  )

  return (
    <>
      <Link href="/users" className="ax-back-link">
        <ArrowLeft /> All users
      </Link>

      <PageHeader
        eyebrow={u.user_type === "staff" ? "Staff account" : "Customer account"}
        title={
          <span className="ax-title-row">
            <span className={"ax-avatar lg" + (u.is_active ? "" : " off")}>{initials(u)}</span>
            {u.first_name} {u.last_name}
            {isMe && <span className="ax-you">you</span>}
            {status}
          </span>
        }
        sub={`${u.last_login_at ? `Last signed in ${timeAgo(u.last_login_at)}` : "Has never signed in"}${
          u.created_at ? ` · account created ${longDate(new Date(u.created_at))}` : ""
        }`}
        actions={
          canUpdate && (
            <button type="button" className="ax-btn ghost" onClick={() => setEditing(true)}>
              <Pencil /> Edit
            </button>
          )
        }
      />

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

      <div className="ax-grid detail">
        <div className="ax-stack">
          <Panel title="Details">
            <dl className="ax-info-grid">
              <Info icon={<Mail />} label="Email">
                {u.email && <a href={`mailto:${u.email}`}>{u.email}</a>}
              </Info>
              <Info icon={<Phone />} label="Phone">
                {u.phone && <a href={`tel:${u.phone}`}>{formatPhone(u.phone)}</a>}
              </Info>
              <Info label="Language">{u.language === "am" ? "Amharic" : "English"}</Info>
              <Info label="Account type">{u.user_type === "staff" ? "Staff (console)" : "Customer (portal)"}</Info>
            </dl>
          </Panel>

          <Panel
            title="Roles"
            sub={canAssign ? "Tick the roles this person should have" : "What this person is allowed to do"}
            action={
              rolesChanged && (
                <div className="ax-inline">
                  <button type="button" className="ax-btn ghost sm" onClick={() => setRoleDraft(null)}>
                    Undo
                  </button>
                  <button type="button" className="ax-btn sm" onClick={saveRoles} disabled={busy === "roles"}>
                    {busy === "roles" && <Loader2 className="ax-spin" />} Save roles
                  </button>
                </div>
              )
            }
          >
            {canAssign && roles.data ? (
              <div className="ax-choice-list padded">
                {roles.data.map((r) => {
                  const on = roleIds.includes(r.id)
                  return (
                    <label key={r.id} className={"ax-choice" + (on ? " on" : "")}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setRoleDraft(on ? roleIds.filter((x) => x !== r.id) : [...roleIds, r.id])}
                      />
                      <span>
                        <strong>
                          {r.name}
                          {r.is_system && <span className="ax-badge plain grey">system</span>}
                        </strong>
                        <small>{r.description || `${r.permission_keys.length} permissions`}</small>
                      </span>
                    </label>
                  )
                })}
              </div>
            ) : u.roles.length ? (
              <div className="ax-chips padded">
                {u.roles.map((r) =>
                  can(ACCESS_PERMS.roleRead) ? (
                    <Link key={r.id} className="ax-chip-role" href={`/roles/view?id=${r.id}`}>
                      <ShieldCheck /> {r.name}
                    </Link>
                  ) : (
                    <span key={r.id} className="ax-chip-role">
                      <ShieldCheck /> {r.name}
                    </span>
                  ),
                )}
              </div>
            ) : (
              <Empty title="No role yet" text="Without a role this person can sign in but sees nothing." />
            )}
          </Panel>

          {can(ACCESS_PERMS.auditRead) && (
            <Panel title="Recent activity" sub="What this person changed, newest first">
              {activity.loading && !activity.data ? (
                <SkelRows rows={3} h={22} />
              ) : activity.error ? (
                <Empty title="Could not load activity" text={activity.error.message} />
              ) : activity.data?.items.length ? (
                <ol className="ax-timeline">
                  {activity.data.items.map((a) => (
                    <li className="ax-tl-item" key={a.id}>
                      <span className="ax-tl-dot" />
                      <div>
                        <div className="ax-tl-text">{describeAction(a.action)}</div>
                        <div className="ax-tl-time">{timeAgo(a.at)}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <Empty title="Nothing yet" text="Changes this person makes will appear here." />
              )}
            </Panel>
          )}
        </div>

        <div className="ax-stack">
          <Panel title="Account" sub="Sign-in and security">
            <div className="ax-actions-list">
              {canUpdate && (
                <button
                  type="button"
                  className="ax-action-row"
                  disabled={isMe || !!busy}
                  title={isMe ? "You cannot deactivate your own account" : undefined}
                  onClick={() =>
                    u.is_active
                      ? window.confirm(`Deactivate ${u.first_name}? They are signed out at once and cannot sign in.`) &&
                        run(
                          "active",
                          () => api(`/users/${u.id}/deactivate`, { method: "POST" }),
                          "Account deactivated and signed out everywhere.",
                        )
                      : run("active", () => api(`/users/${u.id}/activate`, { method: "POST" }), "Account activated.")
                  }
                >
                  <Power />
                  <span>
                    <strong>{u.is_active ? "Deactivate account" : "Activate account"}</strong>
                    <small>{u.is_active ? "Blocks sign-in; nothing is deleted" : "Allows sign-in again"}</small>
                  </span>
                  {busy === "active" && <Loader2 className="ax-spin" />}
                </button>
              )}
              {canUpdate && (
                <button
                  type="button"
                  className="ax-action-row"
                  disabled={!!busy}
                  onClick={() => {
                    setNewPassword(temporaryPassword())
                    setResetDone(null)
                    setError(null)
                    setResetOpen(true)
                  }}
                >
                  <KeyRound />
                  <span>
                    <strong>Reset password</strong>
                    <small>Set a temporary one; they choose a new one at sign-in</small>
                  </span>
                </button>
              )}
              {can(ACCESS_PERMS.sessionRevoke) && (
                <button
                  type="button"
                  className="ax-action-row"
                  disabled={!!busy}
                  onClick={() =>
                    window.confirm(`Sign ${u.first_name} out on every device?`) &&
                    run(
                      "revoke",
                      () => api(`/users/${u.id}/sessions/revoke`, { method: "POST" }),
                      isMe ? "All your sessions were ended." : "Signed out on every device.",
                    )
                  }
                >
                  <LogOut />
                  <span>
                    <strong>Sign out everywhere</strong>
                    <small>For a lost phone or a shared computer</small>
                  </span>
                  {busy === "revoke" && <Loader2 className="ax-spin" />}
                </button>
              )}
              {can(ACCESS_PERMS.userDelete) && (
                <button
                  type="button"
                  className="ax-action-row danger"
                  disabled={isMe || !!busy}
                  title={isMe ? "You cannot delete your own account" : undefined}
                  onClick={remove}
                >
                  <Trash2 />
                  <span>
                    <strong>Delete account</strong>
                    <small>Removes the login; history in the audit log is kept</small>
                  </span>
                  {busy === "delete" && <Loader2 className="ax-spin" />}
                </button>
              )}
              {!canUpdate && !can(ACCESS_PERMS.sessionRevoke) && !can(ACCESS_PERMS.userDelete) && (
                <p className="ax-cell-sub" style={{ padding: "0 22px 18px" }}>
                  You can view this account but not change it.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <UserForm
        open={editing}
        user={u}
        roles={[]}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          setNotice("Changes saved.")
          user.reload()
          if (isMe) void reloadMe()
        }}
      />

      <Drawer
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={resetDone ? "Password reset" : "Reset password"}
        sub={`${u.first_name} ${u.last_name}`}
        footer={
          resetDone ? (
            <button type="button" className="ax-btn" onClick={() => setResetOpen(false)}>
              Done
            </button>
          ) : (
            <>
              <button type="button" className="ax-btn ghost" onClick={() => setResetOpen(false)}>
                Cancel
              </button>
              <button type="button" className="ax-btn" onClick={resetPassword} disabled={busy === "reset"}>
                {busy === "reset" && <Loader2 className="ax-spin" />} Reset password
              </button>
            </>
          )
        }
      >
        {resetDone ? (
          <div className="ax-secret">
            <span className="ax-label">New temporary password</span>
            <div className="ax-secret-row">
              <code>{resetDone}</code>
            </div>
            <p className="ax-field-help">
              Give it to {u.first_name} directly. They were signed out on every device and must choose their own
              password at the next sign-in.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
                <span>{error}</span>
              </div>
            )}
            <Field
              label="Temporary password"
              htmlFor="reset-password"
              help="At least 8 characters with a letter and a digit."
              required
            >
              <input
                id="reset-password"
                className="ax-input plain mono"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <p className="ax-cell-sub">
              {u.first_name} will be signed out on every device. Their old password stops working at once.
            </p>
          </>
        )}
      </Drawer>
    </>
  )
}
