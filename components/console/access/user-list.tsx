"use client"

/**
 * /users — staff and customer accounts.
 *
 * GET /users?q=&user_type=&is_active=&role_id=&page=&page_size=20 (needs arki.identity.user.read).
 * GET /roles fills the role filter and the "New user" form (only with arki.identity.role.read).
 * Filters live in the URL, like the customer list.
 */

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Plus, Search } from "lucide-react"

import { UserForm } from "@/components/console/access/user-form"
import { Empty, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import type { Page, Role, User } from "@/lib/api"
import { ACCESS_PERMS } from "@/lib/access"
import { initials, useAuth } from "@/lib/auth"
import { formatPhone, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 20
const TYPES = [
  ["staff", "Staff"],
  ["customer", "Customers"],
  ["", "All"],
] as const

export function UserList() {
  const { can, user: me } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get("q") ?? ""
  // Staff is the default tab: that is who admins manage most. "all" in the URL shows everyone.
  const typeParam = params.get("type")
  const type = typeParam === "all" ? "" : (typeParam ?? "staff")
  const active = params.get("active") ?? ""
  const roleId = params.get("role") ?? ""
  const page = Math.max(1, Number(params.get("page")) || 1)
  const creating = params.get("new") === "1"

  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if (["q", "type", "active", "role"].some((key) => key in changes)) next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router],
  )

  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => setParams({ q: search.trim() || null }), 350)
    return () => clearTimeout(timer)
  }, [search, q, setParams])

  const list = useApi<Page<User>>("/users", {
    q: q || null,
    user_type: type || null,
    is_active: active === "" ? null : active === "yes",
    role_id: roleId || null,
    page,
    page_size: PAGE_SIZE,
  })
  const roles = useApi<Role[]>(can(ACCESS_PERMS.roleRead) ? "/roles" : null)
  const roleList = roles.data ?? []
  const items = list.data?.items ?? []
  const filtered = !!(q || active || roleId)

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        sub="Who can sign in, what they can do, and when they last did."
        actions={
          can(ACCESS_PERMS.userCreate) && (
            <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
              <Plus /> New user
            </button>
          )
        }
      />

      <section className="ax-card">
        <div className="ax-toolbar">
          <div className="ax-tabs" role="tablist" aria-label="Account type">
            {TYPES.map(([value, label]) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={type === value}
                className={type === value ? "on" : ""}
                onClick={() => setParams({ type: value === "staff" ? null : value || "all" })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ax-toolbar-right">
            <div className="ax-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Name, email or phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search users"
              />
            </div>
            {roleList.length > 0 && (
              <select
                className="ax-select"
                value={roleId}
                onChange={(e) => setParams({ role: e.target.value || null })}
                aria-label="Role"
              >
                <option value="">All roles</option>
                {roleList.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
            <select
              className="ax-select"
              value={active}
              onChange={(e) => setParams({ active: e.target.value || null })}
              aria-label="Status"
            >
              <option value="">Any status</option>
              <option value="yes">Active</option>
              <option value="no">Deactivated</option>
            </select>
          </div>
        </div>

        {list.loading && !list.data ? (
          <SkelRows rows={6} h={24} />
        ) : list.error ? (
          <Empty title="Could not load users" text={list.error.message} />
        ) : items.length === 0 ? (
          <Empty
            title={filtered ? "No users match" : "No accounts yet"}
            text={filtered ? "Try another search or clear the filters." : "Create the first account for a colleague."}
            action={
              filtered && (
                <button
                  type="button"
                  className="ax-btn ghost"
                  onClick={() => setParams({ q: null, active: null, role: null })}
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <div className={"ax-table-wrap" + (list.loading ? " ax-dim" : "")}>
            <table className="ax-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th className="ax-hide-sm">Roles</th>
                  <th className="ax-hide-md">Last sign-in</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="ax-row-click" onClick={() => router.push(`/users/view?id=${u.id}`)}>
                    <td>
                      <div className="ax-person">
                        <span className={"ax-avatar sm" + (u.is_active ? "" : " off")}>{initials(u)}</span>
                        <div style={{ minWidth: 0 }}>
                          <Link
                            className="ax-cell-main ax-row-link"
                            href={`/users/view?id=${u.id}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {u.first_name} {u.last_name}
                            {u.id === me?.id && <span className="ax-you">you</span>}
                          </Link>
                          <div className="ax-cell-sub">{u.email ?? (u.phone && formatPhone(u.phone))}</div>
                        </div>
                      </div>
                    </td>
                    <td className="ax-hide-sm">
                      <div className="ax-chips">
                        {u.roles.length ? (
                          u.roles.map((r) => (
                            <span key={r.id} className="ax-chip-role">
                              {r.name}
                            </span>
                          ))
                        ) : (
                          <span className="ax-faint">No role</span>
                        )}
                      </div>
                    </td>
                    <td className="ax-hide-md ax-cell-sub">{u.last_login_at ? timeAgo(u.last_login_at) : "Never"}</td>
                    <td>
                      {u.is_active ? (
                        u.must_change_password ? (
                          <span className="ax-badge lead" title="Has not chosen their own password yet">
                            new password
                          </span>
                        ) : (
                          <span className="ax-badge active">active</span>
                        )
                      ) : (
                        <span className="ax-badge inactive">deactivated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {list.data && list.data.total > 0 && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={(p) => setParams({ page: p })} />
        )}
      </section>

      <UserForm
        open={creating}
        user={null}
        roles={roleList}
        onClose={() => setParams({ new: null })}
        onSaved={(u) => router.push(`/users/view?id=${u.id}`)}
      />
    </>
  )
}
