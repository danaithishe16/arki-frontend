"use client"

/**
 * /roles — every role as a card: name, description, how many people have it and how many permissions it grants.
 * GET /roles (arki.identity.role.read). "New role" needs arki.identity.role.create.
 */

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Lock, Plus, ShieldCheck, Users } from "lucide-react"

import { RoleForm } from "@/components/console/access/role-form"
import { Empty, PageHeader, SkelRows } from "@/components/console/ui"
import type { Permission, Role } from "@/lib/api"
import { ACCESS_PERMS } from "@/lib/access"
import { useAuth } from "@/lib/auth"
import { useApi } from "@/lib/use-api"

export function RoleList() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const creating = params.get("new") === "1"

  const roles = useApi<Role[]>("/roles")
  const catalogue = useApi<Permission[]>("/permissions")
  const totalPermissions = catalogue.data?.length ?? 0

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Roles & permissions"
        sub="A role is a named set of permissions. People get roles; roles decide what they see and can change."
        actions={
          can(ACCESS_PERMS.roleCreate) && (
            <button type="button" className="ax-btn" onClick={() => router.replace(`${pathname}?new=1`)}>
              <Plus /> New role
            </button>
          )
        }
      />

      {roles.loading && !roles.data ? (
        <section className="ax-card">
          <SkelRows rows={4} h={40} />
        </section>
      ) : roles.error ? (
        <section className="ax-card">
          <Empty title="Could not load roles" text={roles.error.message} />
        </section>
      ) : (
        <div className="ax-role-grid">
          {(roles.data ?? []).map((r) => {
            const share = totalPermissions ? Math.round((r.permission_keys.length / totalPermissions) * 100) : 0
            return (
              <Link key={r.id} href={`/roles/view?id=${r.id}`} className="ax-card ax-role-card">
                <div className="ax-role-top">
                  <span className={"ax-role-icon" + (r.is_system ? " system" : "")}>
                    <ShieldCheck />
                  </span>
                  <div className="ax-chips">
                    {r.is_system && (
                      <span className="ax-badge plain grey" title="Built in: cannot be renamed or deleted">
                        <Lock /> system
                      </span>
                    )}
                    {r.is_default && <span className="ax-badge plain blue">default</span>}
                  </div>
                </div>
                <h2 className="ax-role-name">{r.name}</h2>
                <p className="ax-role-desc">{r.description || "No description yet."}</p>
                <div className="ax-role-meter" aria-hidden="true">
                  <span style={{ width: `${share}%` }} />
                </div>
                <div className="ax-role-foot">
                  <span>
                    <b>{r.permission_keys.length}</b>
                    {totalPermissions ? ` of ${totalPermissions}` : ""} permissions
                  </span>
                  <span>
                    <Users /> {r.user_count} {r.user_count === 1 ? "person" : "people"}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      <RoleForm
        open={creating}
        role={null}
        onClose={() => router.replace(pathname)}
        onSaved={(r) => router.push(`/roles/view?id=${r.id}&created=1`)}
      />
    </>
  )
}
