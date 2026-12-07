/** Small display helpers for the console. Business rules stay in the backend. */

/** Ethiopian fiscal year (8 July – 7 July), same rule as backend app/core/fiscal.py: FY2026/27. */
export function fiscalYearName(on: Date = new Date()): string {
  const y = on.getFullYear()
  const afterStart = on.getMonth() > 6 || (on.getMonth() === 6 && on.getDate() >= 8)
  const start = afterStart ? y : y - 1
  return `FY${start}/${String((start + 1) % 100).padStart(2, "0")}`
}

export function greeting(on: Date = new Date()): string {
  const h = on.getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

export function longDate(on: Date = new Date()): string {
  return on.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
}

export function timeAgo(iso: string, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return "just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} d ago`
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

/** "+251911223344" → "+251 91 122 3344" */
export function formatPhone(phone: string): string {
  const m = /^\+251(\d{2})(\d{3})(\d{4})$/.exec(phone)
  return m ? `+251 ${m[1]} ${m[2]} ${m[3]}` : phone
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US")
}

/** Actions whose generic "<subject> <verb>" reading would sound wrong. Keys match backend record_audit names. */
const ACTION_LABELS: Record<string, string> = {
  "auth.password_change": "Password changed",
  "user.create_super_admin": "Super admin created",
  "user.password_reset": "User password reset",
  "user.profile_update": "Profile updated",
  "user.roles_set": "User roles changed",
  "user.sessions_revoke": "User signed out everywhere",
  "role.permissions_assign": "Role permissions added",
  "role.permissions_remove": "Role permissions removed",
  "role.users_assign": "Users added to role",
  "service.form_schema.save": "Booking form saved",
  "service.activate": "Service shown on the website",
  "service.deactivate": "Service hidden from the website",
  "service.price.create": "Price added",
  "service.price.update": "Price changed",
  "service.price.deactivate": "Price switched off",
  "service_request.create": "Service request created",
  "service_request.web_create": "Service request booked on the website",
  "service_request.update": "Service request changed",
  "service_request.status": "Service request status changed",
  "service_request.assign": "Service request assigned",
  "service_request.note": "Note added to a service request",
  "cms.section_save": "Website draft saved",
  "cms.section_publish": "Website section published",
  "cms.section_discard": "Website draft discarded",
  "cms.section_restore": "Website version restored",
  "cms.media_upload": "Image uploaded",
  "cms.media_update": "Image details changed",
  "cms.media_delete": "Image deleted",
  "cms.message_update": "Website message updated",
  "cms.message_delete": "Website message deleted",
}

/** Audit action → readable sentence: "customer.contact.create" → "Customer contact created". */
export function describeAction(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action]
  const verbs: Record<string, string> = {
    create: "created",
    update: "updated",
    delete: "removed",
    deactivate: "deactivated",
    activate: "activated",
    merge: "merged",
    import: "imported",
    export: "exported",
    save: "saved",
    seed: "seeded",
    login: "signed in",
    logout: "signed out",
  }
  const parts = action.split(".")
  const verb = parts.pop() ?? ""
  const subject = parts.join(" ").replace(/_/g, " ")
  const text = `${subject} ${verbs[verb] ?? verb.replace(/_/g, " ")}`.trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}
