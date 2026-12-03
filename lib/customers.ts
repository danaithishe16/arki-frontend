/** Display labels and permission keys for the customers screens. Values match the backend schemas. */

import type { AssetType, CustomerStatus, CustomerType } from "@/lib/api"

export const CUSTOMER_PERMS = {
  read: "arki.customers.customer.read",
  create: "arki.customers.customer.create",
  update: "arki.customers.customer.update",
  export: "arki.customers.customer.export",
  assetUpdate: "arki.customers.asset.update",
}

export const CUSTOMER_TYPE_LABEL: Record<CustomerType, string> = {
  individual: "Individual",
  business: "Business",
  government: "Government",
  ngo: "NGO",
}

export const CUSTOMER_STATUS_LABEL: Record<CustomerStatus, string> = {
  lead: "Lead",
  active: "Active",
  inactive: "Inactive",
}

export const CHANNEL_LABEL = { sms: "SMS", email: "Email", phone: "Phone call" } as const

export const SOURCE_LABEL: Record<string, string> = {
  staff: "Added by staff",
  web: "Website",
  ai: "AI assistant",
  import: "CSV import",
  referral: "Referral",
}

export const ASSET_TYPE_LABEL: Record<AssetType, string> = {
  overhead_tank: "Overhead tank",
  underground_tank: "Underground tank",
  reservoir: "Reservoir",
  water_well: "Water well",
  borehole: "Borehole",
  pipeline: "Pipeline",
  treatment_unit: "Treatment unit",
  other: "Other",
}

/** "Bole, Addis Ababa" from the address parts that are filled in (smallest first). */
export function placeLine(p: {
  kebele?: string | null
  woreda?: string | null
  subcity?: string | null
  city?: string | null
  region?: string | null
}): string {
  return [p.subcity, p.city, p.region && p.region !== p.city ? p.region : null].filter(Boolean).join(", ")
}

/**
 * Form values are strings (what inputs hold). Before sending, empty strings become `null` for optional fields,
 * so "clear this field" works on update and the backend does not reject "" against its patterns.
 */
export function cleanBody<T extends Record<string, unknown>>(values: T): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    out[key] = typeof value === "string" ? value.trim() || null : value
  }
  return out
}
