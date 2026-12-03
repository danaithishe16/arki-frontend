/**
 * Labels, permission keys and helpers for the Users and Roles screens.
 * Keys match the backend identity router (app/modules/identity/router.py) and permissions-seed.json.
 */

import type { Permission } from "@/lib/api"

export const ACCESS_PERMS = {
  userRead: "arki.identity.user.read",
  userCreate: "arki.identity.user.create",
  userUpdate: "arki.identity.user.update",
  userDelete: "arki.identity.user.delete",
  roleRead: "arki.identity.role.read",
  roleCreate: "arki.identity.role.create",
  roleUpdate: "arki.identity.role.update",
  roleDelete: "arki.identity.role.delete",
  assign: "arki.identity.role-permission.assign",
  sessionRevoke: "arki.identity.session.revoke",
  auditRead: "arki.identity.audit-log.read",
}

/** Module part of a permission key → heading in the role editor (unknown modules are title-cased). */
export const MODULE_LABEL: Record<string, string> = {
  identity: "Users & access",
  customers: "Customers",
  services: "Services",
  requests: "Service requests",
  lab: "Laboratory",
  finance: "Finance",
  cms: "Website content",
  notifications: "Notifications",
  ai: "AI assistant",
  reports: "Reports",
}

const RESOURCE_LABEL: Record<string, string> = {
  "role-permission": "Role assignments",
  "audit-log": "Audit log",
  "form-schema": "Booking forms",
  "price-list": "Price list",
  "service-request": "Service requests",
  "fiscal-year": "Fiscal year",
  "staff-copilot": "Staff copilot",
  session: "Sessions",
}

const ACTION_LABEL: Record<string, string> = {
  read: "View",
  create: "Create",
  update: "Edit",
  delete: "Delete",
  merge: "Merge",
  export: "Export",
  assign: "Assign",
  revoke: "Sign out",
  execute: "Use",
  approve: "Approve",
  publish: "Publish",
  close: "Close",
}

/** Order of the action columns: the common ones first, then anything else alphabetically. */
const ACTION_ORDER = ["read", "create", "update", "delete"]

function titleCase(text: string): string {
  return text.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export const moduleLabel = (m: string) => MODULE_LABEL[m] ?? titleCase(m)
export const resourceLabel = (r: string) => RESOURCE_LABEL[r] ?? titleCase(r) + "s"
export const actionLabel = (a: string) => ACTION_LABEL[a] ?? titleCase(a)

export interface PermissionGroup {
  module: string
  resources: { resource: string; permissions: Permission[] }[]
}

/** Catalogue → modules → resources → actions, in a stable reading order. */
export function groupPermissions(list: Permission[]): PermissionGroup[] {
  const modules = new Map<string, Map<string, Permission[]>>()
  for (const p of list) {
    if (!modules.has(p.module)) modules.set(p.module, new Map())
    const resources = modules.get(p.module)!
    if (!resources.has(p.resource)) resources.set(p.resource, [])
    resources.get(p.resource)!.push(p)
  }
  const rank = (a: string) => {
    const i = ACTION_ORDER.indexOf(a)
    return i === -1 ? 10 : i
  }
  return [...modules.entries()].map(([module, resources]) => ({
    module,
    resources: [...resources.entries()].map(([resource, permissions]) => ({
      resource,
      permissions: [...permissions].sort((x, y) => rank(x.action) - rank(y.action) || x.action.localeCompare(y.action)),
    })),
  }))
}

/**
 * The backend's password rules (app/core/security.py password_policy_errors): 8–128 characters, a letter and a
 * digit, not the email or phone. Returns the first broken rule, or null.
 */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "At least 8 characters."
  if (password.length > 128) return "At most 128 characters."
  if (!/[A-Za-z]/.test(password)) return "Add at least one letter."
  if (!/\d/.test(password)) return "Add at least one digit."
  return null
}

/** A readable temporary password like "Tana-4821-Lake": easy to read out over the phone, meets the policy. */
export function temporaryPassword(): string {
  const words = ["Abay", "Tana", "Lake", "River", "Rain", "Spring", "Well", "Cloud", "Stone", "Coffee", "Teff", "Sun"]
  const random = new Uint32Array(3)
  crypto.getRandomValues(random)
  const pick = (n: number) => words[n % words.length]
  return `${pick(random[0])}-${String(1000 + (random[1] % 9000))}-${pick(random[2])}`
}

/** "0911 22 33 44" → "0911223344". The users API accepts digits with an optional leading + (no spaces). */
export function compactPhone(phone: string): string {
  return phone.replace(/[\s\-().]/g, "")
}
