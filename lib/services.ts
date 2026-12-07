/**
 * Labels, permission keys and small helpers for the service screens (/services).
 * The values match the backend (app/modules/services/schemas.py and forms.py).
 */

import type { FormField, FormFieldType, LocalizedText, PriceItem, PriceUnit, ServiceCategory } from "@/lib/api"

export const SERVICE_PERMS = {
  read: "arki.services.service.read",
  create: "arki.services.service.create",
  update: "arki.services.service.update",
  form: "arki.services.form-schema.update",
  prices: "arki.services.price-list.update",
}

export const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  cleaning: "Cleaning",
  "water-quality": "Water quality",
  consultancy: "Consultancy",
  "facility-management": "Facility management",
  other: "Other",
}

/** "per …" words for a price line. */
export const UNIT_LABEL: Record<PriceUnit, string> = {
  tank: "tank",
  m3: "m³",
  sample: "sample",
  visit: "visit",
  hour: "hour",
  day: "day",
  site: "site",
  item: "item",
  km: "km",
}

export const FIELD_TYPE_LABEL: Record<FormFieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  number: "Number",
  select: "Choose one",
  multiselect: "Choose several",
  checkbox: "Tick box",
  date: "Date",
  phone: "Phone",
  email: "Email",
}

/** Same patterns as the backend: service codes are kebab-case, field keys snake_case, option values short ids. */
export const CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const KEY_PATTERN = /^[a-z][a-z0-9_]{0,49}$/
export const VALUE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,49}$/

/** "Tank Cleaning!" → "tank-cleaning" (suggested code while typing the name). */
export function toCode(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "")
}

/** "How many tanks?" → "how_many_tanks" (suggested field key / option value). */
export function toKey(text: string): string {
  const key = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50)
    .replace(/_+$/, "")
  return /^[a-z]/.test(key) ? key : key ? "q_" + key : ""
}

/** Amharic when asked for and present, otherwise English. */
export function t(text: LocalizedText | null | undefined, lang: "en" | "am" = "en"): string {
  if (!text) return ""
  return (lang === "am" && text.am?.trim()) || text.en
}

/** "2500.00" → "2,500.00 Br" */
export function formatBirr(amount: string | number): string {
  const n = typeof amount === "number" ? amount : Number(amount)
  if (!Number.isFinite(n)) return "—"
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " Br"
}

/** Price with VAT, rounded to cents like the backend. */
export function withVat(unitPrice: string | number, vatRate: string | number): number {
  const p = Number(unitPrice) || 0
  const v = Number(vatRate) || 0
  return Math.round(p * (100 + v)) / 100
}

export type PriceState = "current" | "upcoming" | "ended" | "off"
export const PRICE_STATE_LABEL: Record<PriceState, string> = {
  current: "Current",
  upcoming: "Upcoming",
  ended: "Ended",
  off: "Switched off",
}

/** Today's date in Addis Ababa as YYYY-MM-DD (the backend counts prices by Addis Ababa days, not UTC). */
export function addisToday(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 864e5)
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" })
}

/** Where a price line stands today (YYYY-MM-DD). */
export function priceState(item: PriceItem, today = addisToday()): PriceState {
  if (!item.is_active) return "off"
  if (item.is_current) return "current"
  if (item.valid_from > today) return "upcoming"
  return "ended"
}

/** "Every 6 months" / "Every 90 days" for recurring services. */
export function intervalLabel(days: number | null): string {
  if (!days) return ""
  if (days % 365 === 0) return days === 365 ? "Every year" : `Every ${days / 365} years`
  if (days % 30 === 0) return days === 30 ? "Every month" : `Every ${days / 30} months`
  if (days % 7 === 0) return days === 7 ? "Every week" : `Every ${days / 7} weeks`
  return `Every ${days} days`
}

/** Field types whose min/max mean something, and what they mean. */
export function limitsLabel(type: FormFieldType): { min: string; max: string } | null {
  if (type === "number") return { min: "Smallest number", max: "Largest number" }
  if (type === "text" || type === "textarea") return { min: "Fewest characters", max: "Most characters" }
  if (type === "multiselect") return { min: "Fewest choices", max: "Most choices" }
  return null
}

export const hasOptions = (type: FormFieldType) => type === "select" || type === "multiselect"

/** Problems the backend would refuse, found before saving: {"fields.2.key": "message"}, plus "_form". */
export function formProblems(fields: FormField[]): Record<string, string> {
  const out: Record<string, string> = {}
  if (!fields.length) out._form = "Add at least one question."
  if (fields.length > 50) out._form = "A form can have at most 50 questions."
  const seen = new Map<string, number>()
  fields.forEach((f, i) => {
    const at = `fields.${i}.`
    if (!f.label.en.trim()) out[at + "label"] = "Write the question in English."
    if (!KEY_PATTERN.test(f.key)) out[at + "key"] = "Small letters, numbers and _ only, starting with a letter."
    else if (seen.has(f.key)) out[at + "key"] = `Same answer name as question ${(seen.get(f.key) ?? 0) + 1}.`
    else seen.set(f.key, i)
    if (f.min != null && f.max != null && f.min > f.max) out[at + "max"] = "Must be at least the smallest value."
    if (hasOptions(f.type)) {
      const opts = f.options ?? []
      if (!opts.length) out[at + "options"] = "Add at least one choice."
      const values = new Set<string>()
      opts.forEach((o, j) => {
        if (!o.label.en.trim()) out[`${at}options.${j}.label`] = "Write the choice."
        if (!VALUE_PATTERN.test(o.value)) out[`${at}options.${j}.value`] = "Small letters, numbers, - and _ only."
        else if (values.has(o.value)) out[`${at}options.${j}.value`] = "Two choices have the same value."
        values.add(o.value)
      })
    }
  })
  return out
}

/** The form as the backend expects it: empty Amharic/help/limits removed, options only where they belong. */
export function cleanForm(fields: FormField[]): { fields: FormField[] } {
  const loc = (x: LocalizedText | null | undefined): LocalizedText | null =>
    x && x.en.trim() ? { en: x.en.trim(), ...(x.am?.trim() ? { am: x.am.trim() } : {}) } : null
  return {
    fields: fields.map((f) => {
      const out: FormField = { key: f.key, type: f.type, label: loc(f.label) ?? { en: "" }, required: !!f.required }
      const help = loc(f.help)
      if (help) out.help = help
      if (limitsLabel(f.type)) {
        if (f.min != null && !Number.isNaN(f.min)) out.min = f.min
        if (f.max != null && !Number.isNaN(f.max)) out.max = f.max
      }
      if (hasOptions(f.type))
        out.options = (f.options ?? []).map((o) => ({ value: o.value, label: loc(o.label) ?? { en: "" } }))
      return out
    }),
  }
}
