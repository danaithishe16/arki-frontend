/**
 * The one API client (CLAUDE.md rule 5). Every call to the Arki backend goes through `api()`.
 *
 * - Base URL: NEXT_PUBLIC_API_URL (default http://localhost:8000/api/v1).
 * - `credentials: "include"` sends the httpOnly auth cookies (arkiAccessToken / arkiRefreshToken) that the
 *   backend sets at login. The frontend never sees or stores the tokens.
 * - On 401 it calls POST /public/auth/refresh once and retries; if that fails the caller gets ApiError 401.
 * - Errors use the backend shape {code, message, details} (backend docs/api.md "Errors").
 */

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "")

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

type Query = Record<string, string | number | boolean | null | undefined>

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE"
  body?: unknown
  query?: Query
  /** Skip the automatic refresh-and-retry (used by the auth calls themselves). */
  noRefresh?: boolean
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(API_BASE + path)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== "") url.searchParams.set(key, String(value))
  }
  return url.toString()
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  // FormData (file uploads) is sent as multipart: the browser sets Content-Type with the boundary itself.
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData
  return fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-Client-Type": "web",
      ...(options.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
    },
    body: isForm ? (options.body as FormData) : options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })
}

// Several calls can hit 401 at the same moment: they share one refresh request.
let refreshing: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  refreshing ??= send("/public/auth/refresh", { method: "POST", noRefresh: true })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

/**
 * 422 VALIDATION_ERROR → {field: message}. The backend sends `details.errors[].field` like "body.phone";
 * the "body." prefix is dropped so the keys match the form field names.
 */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || error.code !== "VALIDATION_ERROR") return {}
  const list = Array.isArray(error.details.errors) ? error.details.errors : []
  const out: Record<string, string> = {}
  for (const item of list as { field?: string; message?: string }[]) {
    const field = (item.field ?? "").replace(/^body\.?/, "") || "_form"
    out[field] ??= (item.message ?? "Invalid value").replace(/^Value error, /, "")
  }
  return out
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json()
    return new ApiError(res.status, body.code ?? "ERROR", body.message ?? res.statusText, body.details ?? {})
  } catch {
    return new ApiError(res.status, "ERROR", res.statusText || "Request failed")
  }
}

// Called when the session is gone for good (401 and the refresh failed). lib/auth.tsx listens and signs the
// user out locally, so the console guard sends them to /login?next=<this page> instead of showing errors.
let expiredListener: (() => void) | null = null
export function onSessionExpired(listener: (() => void) | null) {
  expiredListener = listener
}

/** Send, refresh once on 401, map failures to ApiError. Returns the successful Response. */
async function request(path: string, options: RequestOptions): Promise<Response> {
  let res: Response
  try {
    res = await send(path, options)
    if (res.status === 401 && !options.noRefresh) {
      if (await refreshSession()) res = await send(path, options)
      if (res.status === 401) expiredListener?.()
    }
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the Arki server. Is the backend running?")
  }
  if (!res.ok) throw await toError(res)
  return res
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await request(path, options)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/** For file downloads (CSV export): same cookies and refresh, but returns the raw file. */
export async function apiBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  return (await request(path, options)).blob()
}

// --- shapes returned by the backend (subset used by the console) ----------------------------------------

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface RoleRef {
  id: string
  name: string
  redirect_url: string | null
}

export interface Me {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  user_type: "staff" | "customer"
  language: "en" | "am"
  avatar_url: string | null
  is_active: boolean
  roles: RoleRef[]
  must_change_password: boolean
  last_login_at: string | null
  permissions: string[]
}

/** Backend UserOut (app/modules/identity/schemas.py): a staff or customer account. */
export interface User {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  user_type: "staff" | "customer"
  language: "en" | "am"
  avatar_url: string | null
  is_active: boolean
  roles: RoleRef[]
  must_change_password: boolean
  last_login_at: string | null
  created_at: string | null
}

/** Backend RoleOut. System roles cannot be renamed or deleted, and their permissions are managed by the backend. */
export interface Role {
  id: string
  name: string
  description: string | null
  redirect_url: string | null
  is_system: boolean
  is_default: boolean
  permission_keys: string[]
  user_count: number
  created_at: string | null
}

/** One entry of GET /permissions: key = arki.<module>.<resource>.<action>. */
export interface Permission {
  key: string
  module: string
  resource: string
  action: string
  description: string | null
  is_deprecated: boolean
}

export interface LoginResponse {
  result: "success"
  password_change_required: boolean
  access_token_expires_in: number
  user: Me
}

export interface LocalizedText {
  en: string
  am?: string | null
}

export type CustomerType = "individual" | "business" | "government" | "ngo"
export type CustomerStatus = "lead" | "active" | "inactive"

/** Backend CustomerOut (app/modules/customers/schemas.py). */
export interface Customer {
  id: string
  code: string
  type: CustomerType
  name: string
  tin: string | null
  phone: string
  email: string | null
  region: string | null
  city: string | null
  subcity: string | null
  woreda: string | null
  kebele: string | null
  address_line: string | null
  preferred_channel: "sms" | "email" | "phone"
  language: "en" | "am"
  status: CustomerStatus
  source: string
  account_manager_id: string | null
  user_id: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CustomerSummary {
  id: string
  code: string
  type: CustomerType
  name: string
  phone: string
  email: string | null
  tin: string | null
  status: CustomerStatus
}

/** One possible duplicate from POST /customers/check-duplicates or a 409 CUSTOMER_DUPLICATE. */
export interface DuplicateMatch {
  customer: CustomerSummary
  reasons: ("phone" | "email" | "tin" | "name")[]
}

export interface Contact {
  id: string
  customer_id: string
  name: string
  role: string | null
  phone: string | null
  email: string | null
  is_primary: boolean
}

export interface Site {
  id: string
  customer_id: string
  name: string
  region: string | null
  city: string | null
  subcity: string | null
  woreda: string | null
  kebele: string | null
  address_line: string | null
  landmark: string | null
  latitude: string | null
  longitude: string | null
  is_active: boolean
}

export type AssetType =
  | "overhead_tank"
  | "underground_tank"
  | "reservoir"
  | "water_well"
  | "borehole"
  | "pipeline"
  | "treatment_unit"
  | "other"

export interface Asset {
  id: string
  site_id: string
  asset_type: AssetType
  name: string
  capacity_m3: string | null
  material: string | null
  installed_on: string | null
  attributes: Record<string, unknown>
  is_active: boolean
}

export interface Service {
  id: string
  /** Permanent kebab-case id used in website links ("tank-cleaning"); cannot change after creation. */
  code: string
  category: ServiceCategory
  name: LocalizedText
  short_name: LocalizedText
  summary: LocalizedText | null
  provides: LocalizedText[]
  benefits: LocalizedText[]
  is_recurring: boolean
  default_interval_days: number | null
  display_order: number
  /** false = hidden from the website (existing requests and invoices keep it). */
  is_active: boolean
  /** Current booking-form version; null = no form yet. */
  form_version: number | null
  created_at: string
  updated_at: string
}

export type ServiceCategory = "cleaning" | "water-quality" | "consultancy" | "facility-management" | "other"
export type PriceUnit = "tank" | "m3" | "sample" | "visit" | "hour" | "day" | "site" | "item" | "km"
export type FormFieldType =
  "text" | "textarea" | "number" | "select" | "multiselect" | "checkbox" | "date" | "phone" | "email"

/** One question of a booking form (backend app/modules/services/forms.py FormField). */
export interface FormField {
  /** snake_case, the JSON key of the answer. */
  key: string
  type: FormFieldType
  label: LocalizedText
  help?: LocalizedText | null
  required?: boolean
  /** number: smallest/largest value; text/textarea: shortest/longest length; multiselect: fewest/most choices. */
  min?: number | null
  max?: number | null
  /** Only for select / multiselect. */
  options?: { value: string; label: LocalizedText }[] | null
}

export interface FormSchema {
  version: number
  is_current: boolean
  schema: { fields: FormField[] }
  created_by: string | null
  created_at: string
}

/** Money comes as a string ("2500.00"), always Ethiopian Birr. */
export interface PriceItem {
  id: string
  service_id: string
  name: LocalizedText
  unit: PriceUnit
  unit_price: string
  vat_rate: string
  price_with_vat: string
  valid_from: string
  valid_to: string | null
  display_order: number
  /** false = switched off (kept for history). */
  is_active: boolean
  /** Active and valid today. */
  is_current: boolean
}

export interface AuditLog {
  id: string
  actor_id: string | null
  /** "First Last" of the actor; null for system actions or unknown users. */
  actor_name?: string | null
  action: string
  entity: string
  entity_id: string | null
  /** Field values before / after the change (never passwords or tokens). */
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
  ip?: string | null
  at: string
}

// --- website content (CMS) -------------------------------------------------------------------------------

export interface CmsSection {
  key: string
  draft: Record<string, unknown>
  published: Record<string, unknown> | null
  /** Number of times it was published; 0 = never (the website still shows the default text). */
  version: number
  has_draft_changes: boolean
  published_at: string | null
  published_by_name: string | null
  updated_at: string
  updated_by_name: string | null
}

export interface CmsVersion {
  version: number
  content: Record<string, unknown>
  published_at: string
  published_by_name: string | null
}

export interface MediaItem {
  id: string
  /** "/media/<file>" on the API server; show it with mediaUrl() from lib/site-content.ts */
  url: string
  original_name: string
  content_type: string
  size: number
  alt: string | null
  created_at: string
}

export interface WebsiteMessage {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string | null
  message: string
  status: "new" | "read" | "archived"
  created_at: string
  read_at: string | null
  read_by_name: string | null
}

export type MessageCounts = Record<WebsiteMessage["status"], number>

export interface AuditFilters {
  entities: string[]
  actions: string[]
}

// --- service requests -------------------------------------------------------------------------------------

export type RequestStatus = "new" | "scheduled" | "completed" | "cancelled"
export type RequestPriority = "normal" | "urgent"
export type RequestChannel = "web" | "staff" | "phone"
export type RequestCounts = Record<RequestStatus, number>

export interface PersonRef {
  id: string
  name: string
}

/** One row of GET /service-requests (backend app/modules/requests/schemas.py RequestListItem). */
export interface RequestListItem {
  id: string
  number: string
  status: RequestStatus
  priority: RequestPriority
  channel: RequestChannel
  created_at: string
  requested_date: string | null
  scheduled_date: string | null
  customer: { id: string; code: string; name: string; phone: string }
  service: { id: string; code: string; short_name: LocalizedText }
  assigned: PersonRef | null
}

/** GET /service-requests/{id}. `form` is the form version the request was made with (labels for the answers). */
export interface ServiceRequest {
  id: string
  number: string
  status: RequestStatus
  priority: RequestPriority
  channel: RequestChannel
  created_at: string
  updated_at: string
  requested_date: string | null
  scheduled_date: string | null
  completed_at: string | null
  cancel_reason: string | null
  notes: string | null
  contact_name: string | null
  contact_phone: string | null
  contact_email: string | null
  answers: Record<string, unknown>
  form_version: number | null
  form: { fields: FormField[] } | null
  customer: { id: string; code: string; name: string; phone: string; email: string | null; status: CustomerStatus }
  site: {
    id: string
    name: string
    city: string | null
    subcity: string | null
    woreda: string | null
    address_line: string | null
    landmark: string | null
  } | null
  service: { id: string; code: string; name: LocalizedText; short_name: LocalizedText }
  assigned: PersonRef | null
  created_by_name: string | null
}

export interface RequestEvent {
  id: string
  kind: "created" | "status" | "assigned" | "note" | "updated"
  from_status: RequestStatus | null
  to_status: RequestStatus | null
  note: string | null
  data: Record<string, unknown> | null
  actor_id: string | null
  actor_name: string | null
  at: string
}
