/**
 * Labels, permission keys and status rules for the service-request screens (/requests).
 * The status rules mirror the backend (app/modules/requests/service.py); the backend still checks every move.
 */

import type { FormField, RequestChannel, RequestPriority, RequestStatus } from "@/lib/api"
import { t } from "@/lib/services"

export const REQUEST_PERMS = {
  read: "arki.requests.service-request.read",
  create: "arki.requests.service-request.create",
  update: "arki.requests.service-request.update",
  assign: "arki.requests.service-request.assign",
}

export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: "New",
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
}

/** Badge colour class (console.css .ax-badge.*). */
export const STATUS_TONE: Record<RequestStatus, string> = {
  new: "lead",
  scheduled: "warn",
  completed: "active",
  cancelled: "inactive",
}

export const PRIORITY_LABEL: Record<RequestPriority, string> = { normal: "Normal", urgent: "Urgent" }

export const CHANNEL_LABEL: Record<RequestChannel, string> = {
  web: "Website booking",
  staff: "Added by staff",
  phone: "Phone call",
}

/** Where each status can go next. "scheduled → scheduled" is a new date (reschedule). */
export const NEXT_STATUS: Record<RequestStatus, RequestStatus[]> = {
  new: ["scheduled", "cancelled"],
  scheduled: ["scheduled", "completed", "new", "cancelled"],
  completed: [],
  cancelled: ["new"],
}

/** Button text for a move from → to. */
export function moveLabel(from: RequestStatus, to: RequestStatus): string {
  if (to === "scheduled") return from === "scheduled" ? "Change date" : "Schedule"
  if (to === "completed") return "Mark done"
  if (to === "cancelled") return "Cancel request"
  return from === "cancelled" ? "Reopen" : "Unschedule"
}

/** "Tue 8 Dec 2026" from "2026-12-08" (a date without a time: read it as a calendar day, not UTC midnight). */
export function dayText(iso: string | null | undefined): string {
  if (!iso) return ""
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

/** An answer as text, using the form's option labels: "Overhead tank, Underground tank", "Yes", "3". */
export function answerText(field: FormField, value: unknown): string {
  if (value === null || value === undefined || value === "") return ""
  const label = (v: unknown) => {
    const opt = field.options?.find((o) => o.value === v)
    return opt ? t(opt.label) : String(v)
  }
  if (field.type === "checkbox") return value ? "Yes" : "No"
  if (field.type === "multiselect") return Array.isArray(value) ? value.map(label).join(", ") : String(value)
  if (field.type === "select") return label(value)
  if (field.type === "date") return dayText(String(value))
  return String(value)
}

/**
 * Typed answers → what the backend expects: numbers as numbers, phone numbers without spaces, empty answers left out, ticks only when ticked
 * (a required tick box must be true). Keys not in the form are dropped.
 */
export function cleanAnswers(fields: FormField[], values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) {
    const v = values[f.key]
    if (f.type === "checkbox") {
      if (v) out[f.key] = true
    } else if (f.type === "multiselect") {
      if (Array.isArray(v) && v.length) out[f.key] = v
    } else if (f.type === "number") {
      if (v !== "" && v !== null && v !== undefined && !Number.isNaN(Number(v))) out[f.key] = Number(v)
    } else if (f.type === "phone") {
      // the backend wants digits only ("+251911223344" or "0911223344"): drop spaces, dashes and brackets
      if (typeof v === "string" && v.trim()) out[f.key] = v.replace(/[\s\-().]/g, "")
    } else if (typeof v === "string" && v.trim()) out[f.key] = v.trim()
  }
  return out
}

/** Backend FORM_INVALID details.errors [{field, message}] → {key: message}. */
export function answerErrors(details: Record<string, unknown>): Record<string, string> {
  const list = Array.isArray(details.errors) ? (details.errors as { field?: string; message?: string }[]) : []
  const out: Record<string, string> = {}
  for (const e of list) out[(e.field ?? "_form").replace(/^answers\./, "")] ??= e.message ?? "Invalid answer"
  return out
}
