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
  return fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-Client-Type": "web",
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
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

async function toError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json()
    return new ApiError(res.status, body.code ?? "ERROR", body.message ?? res.statusText, body.details ?? {})
  } catch {
    return new ApiError(res.status, "ERROR", res.statusText || "Request failed")
  }
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res: Response
  try {
    res = await send(path, options)
    if (res.status === 401 && !options.noRefresh && (await refreshSession())) {
      res = await send(path, options)
    }
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the Arki server. Is the backend running?")
  }
  if (!res.ok) throw await toError(res)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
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

export interface Customer {
  id: string
  code: string
  type: "individual" | "business" | "government" | "ngo"
  name: string
  phone: string
  email: string | null
  city: string | null
  subcity: string | null
  status: "lead" | "active" | "inactive"
  source: string
  created_at: string
}

export interface Service {
  id: string
  code: string
  category: string
  name: LocalizedText
  short_name: LocalizedText
  is_recurring: boolean
  default_interval_days: number | null
  is_active: boolean
  form_version: number | null
}

export interface AuditLog {
  id: string
  actor_id: string | null
  action: string
  entity: string
  entity_id: string | null
  at: string
}
