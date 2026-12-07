"use client"

/**
 * /audit-log — every recorded change: who did what, to which record, and when. Read-only by design: audit
 * rows can never be edited or deleted (backend: core.audit_logs, written by record_audit()).
 *
 * GET /audit-logs?actor_id=&entity=&action=&date_from=&date_to=&page=&page_size=25 (arki.identity.audit-log.read)
 * GET /audit-logs/filters → the entity and action values for the two selects
 * GET /users?user_type=staff&page_size=100 → the "Person" select (only with arki.identity.user.read)
 * Clicking a row opens the change: each field before and after.
 */

import { useCallback, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Globe2, X } from "lucide-react"

import { Drawer, Empty, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import type { AuditFilters, AuditLog, Page, User } from "@/lib/api"
import { ACCESS_PERMS } from "@/lib/access"
import { useAuth } from "@/lib/auth"
import { describeAction, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 25

/** Backend entity names → words. Unknown ones are shown with underscores turned into spaces. */
const ENTITY_LABEL: Record<string, string> = {
  user: "User",
  role: "Role",
  session: "Session",
  customer: "Customer",
  customer_contact: "Contact",
  site: "Site",
  asset: "Asset",
  service: "Service",
  form_schema: "Booking form",
  price_list: "Price list",
  price_item: "Price",
  cms_section: "Website section",
  cms_media: "Image",
  cms_message: "Website message",
  service_request: "Service request",
}

export function entityLabel(entity: string): string {
  const text = ENTITY_LABEL[entity] ?? entity.replace(/[_.-]/g, " ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Where a record can be opened in the console, if it has a page. */
function recordHref(log: AuditLog): string | null {
  if (!log.entity_id) return null
  switch (log.entity) {
    case "user":
      return `/users/view?id=${log.entity_id}`
    case "role":
      return `/roles/view?id=${log.entity_id}`
    case "customer":
      return `/customers/view?id=${log.entity_id}`
    case "service":
      return `/services/view?id=${log.entity_id}${log.action === "service.form_schema.save" ? "&tab=form" : ""}`
    case "service_request":
      return `/requests/view?id=${log.entity_id}`
    case "cms_section":
      return `/website?section=${log.entity_id}`
    case "cms_message":
      return `/website/messages?open=${log.entity_id}`
    case "cms_media":
      return "/website/media"
    default:
      return null
  }
}

function dayLabel(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return "Today"
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday"
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })

function initialsOf(name: string | null | undefined): string {
  if (!name) return "·"
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("")
}

/** One value in the change table: text as is, lists and objects as short JSON, empty as a dash. */
function show(value: unknown): ReactNode {
  if (value === null || value === undefined || value === "") return <span className="ax-faint">—</span>
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "string" || typeof value === "number") return String(value)
  return <code className="ax-json">{JSON.stringify(value, null, 1)}</code>
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export function AuditLogScreen() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const actor = params.get("actor") ?? ""
  const entity = params.get("entity") ?? ""
  const action = params.get("action") ?? ""
  const from = params.get("from") ?? ""
  const to = params.get("to") ?? ""
  const openId = params.get("open")
  const page = Math.max(1, Number(params.get("page")) || 1)

  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if (["actor", "entity", "action", "from", "to"].some((key) => key in changes)) next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router],
  )

  const logs = useApi<Page<AuditLog>>("/audit-logs", {
    actor_id: actor || null,
    entity: entity || null,
    action: action || null,
    date_from: from || null,
    date_to: to || null,
    page,
    page_size: PAGE_SIZE,
  })
  const filters = useApi<AuditFilters>("/audit-logs/filters")
  const people = useApi<Page<User>>(can(ACCESS_PERMS.userRead) ? "/users" : null, {
    user_type: "staff",
    page_size: 100,
  })

  const items = logs.data?.items ?? []
  const filtered = !!(actor || entity || action || from || to)
  // Only offer the actions that belong to the chosen area ("customer" → customer.*), so the list stays short.
  const actions = (filters.data?.actions ?? []).filter((a) => !entity || a.startsWith(entity.split("_")[0]))
  const open = items.find((l) => l.id === openId) ?? null

  let lastDay = ""

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Audit log"
        sub="Every change in the system: who made it, what changed and when. Entries can never be edited or deleted."
      />

      <section className="ax-card">
        <div className="ax-toolbar ax-audit-filters">
          {people.data && (
            <select
              className="ax-select"
              value={actor}
              onChange={(e) => setParams({ actor: e.target.value || null })}
              aria-label="Person"
            >
              <option value="">Everyone</option>
              {people.data.items.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.first_name} {u.last_name}
                </option>
              ))}
            </select>
          )}
          <select
            className="ax-select"
            value={entity}
            onChange={(e) => setParams({ entity: e.target.value || null, action: null })}
            aria-label="Area"
          >
            <option value="">All areas</option>
            {(filters.data?.entities ?? []).map((e) => (
              <option key={e} value={e}>
                {entityLabel(e)}
              </option>
            ))}
          </select>
          <select
            className="ax-select"
            value={action}
            onChange={(e) => setParams({ action: e.target.value || null })}
            aria-label="Action"
          >
            <option value="">All actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {describeAction(a)}
              </option>
            ))}
          </select>
          <label className="ax-date">
            <span>From</span>
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setParams({ from: e.target.value || null })}
            />
          </label>
          <label className="ax-date">
            <span>To</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setParams({ to: e.target.value || null })}
            />
          </label>
          {filtered && (
            <button
              type="button"
              className="ax-btn ghost sm"
              onClick={() => setParams({ actor: null, entity: null, action: null, from: null, to: null })}
            >
              <X /> Clear
            </button>
          )}
          {logs.data && <span className="ax-audit-total">{logs.data.total.toLocaleString("en-US")} entries</span>}
        </div>

        {logs.loading && !logs.data ? (
          <SkelRows rows={8} h={22} />
        ) : logs.error ? (
          <Empty title="Could not load the audit log" text={logs.error.message} />
        ) : items.length === 0 ? (
          <Empty
            title={filtered ? "No entries match" : "Nothing recorded yet"}
            text={filtered ? "Try a wider date range or clear the filters." : "Changes appear here as people work."}
          />
        ) : (
          <div className={"ax-table-wrap" + (logs.loading ? " ax-dim" : "")}>
            <table className="ax-table ax-audit-table">
              <thead>
                <tr>
                  <th style={{ width: 92 }}>Time</th>
                  <th>Person</th>
                  <th>What happened</th>
                  <th className="ax-hide-sm">Record</th>
                  <th className="ax-hide-md">From</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => {
                  const day = dayLabel(log.at)
                  const header = day !== lastDay
                  lastDay = day
                  const href = recordHref(log)
                  return [
                    header && (
                      <tr key={`day-${log.id}`} className="ax-day-row">
                        <td colSpan={5}>{day}</td>
                      </tr>
                    ),
                    <tr key={log.id} className="ax-row-click" onClick={() => setParams({ open: log.id })}>
                      <td className="ax-mono-cell" title={new Date(log.at).toLocaleString("en-GB")}>
                        {clock(log.at)}
                      </td>
                      <td>
                        <div className="ax-person">
                          <span className={"ax-avatar sm" + (log.actor_id ? "" : " system")}>
                            {log.actor_id ? initialsOf(log.actor_name) : <Globe2 />}
                          </span>
                          <span className="ax-cell-main">
                            {log.actor_name ?? (log.actor_id ? "Unknown user" : "System / website")}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="ax-cell-main">{describeAction(log.action)}</span>
                        <div className="ax-cell-sub ax-mono">{log.action}</div>
                      </td>
                      <td className="ax-hide-sm">
                        <span className="ax-chip-role">{entityLabel(log.entity)}</span>
                        {href && (
                          <Link
                            className="ax-link ax-record-link"
                            href={href}
                            onClick={(e) => e.stopPropagation()}
                            title="Open this record"
                          >
                            Open <ArrowRight />
                          </Link>
                        )}
                      </td>
                      <td className="ax-hide-md ax-cell-sub ax-mono">{log.ip ?? "—"}</td>
                    </tr>,
                  ]
                })}
              </tbody>
            </table>
          </div>
        )}

        {logs.data && logs.data.total > 0 && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={logs.data.total} onPage={(p) => setParams({ page: p })} />
        )}
      </section>

      <AuditDrawer log={open} onClose={() => setParams({ open: null })} />
    </>
  )
}

function AuditDrawer({ log, onClose }: { log: AuditLog | null; onClose: () => void }) {
  const before = log?.before ?? null
  const after = log?.after ?? null
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].sort()
  const href = log ? recordHref(log) : null

  return (
    <Drawer
      open={!!log}
      onClose={onClose}
      title={log ? describeAction(log.action) : ""}
      sub={log ? `${new Date(log.at).toLocaleString("en-GB")} · ${timeAgo(log.at)}` : ""}
      footer={
        <>
          {href && (
            <Link className="ax-btn ghost" href={href}>
              Open the record
            </Link>
          )}
          <button type="button" className="ax-btn" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      {log && (
        <>
          <dl className="ax-audit-facts">
            <div>
              <dt>Person</dt>
              <dd>{log.actor_name ?? (log.actor_id ? "Unknown user" : "System / website")}</dd>
            </div>
            <div>
              <dt>Record</dt>
              <dd>
                {entityLabel(log.entity)}
                {log.entity_id && <span className="ax-mono ax-faint"> · {log.entity_id}</span>}
              </dd>
            </div>
            <div>
              <dt>Action key</dt>
              <dd className="ax-mono">{log.action}</dd>
            </div>
            <div>
              <dt>IP address</dt>
              <dd className="ax-mono">{log.ip ?? "—"}</dd>
            </div>
          </dl>

          <h3 className="ax-drawer-h3">Changes</h3>
          {keys.length === 0 ? (
            <p className="ax-cell-sub">No field values were recorded for this action.</p>
          ) : (
            <div className="ax-table-wrap">
              <table className="ax-table ax-diff">
                <thead>
                  <tr>
                    <th>Field</th>
                    {before && <th>Before</th>}
                    <th>{before ? "After" : "Value"}</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => {
                    const changed = !!before && !!after && !same(before[k], after[k])
                    return (
                      <tr key={k} className={changed ? "changed" : ""}>
                        <td className="ax-mono">{k}</td>
                        {before && <td className="was">{show(before[k])}</td>}
                        <td className="now">{show(after ? after[k] : undefined)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="ax-field-help" style={{ marginTop: 16 }}>
            Passwords, tokens and other secrets are never written to the audit log.
          </p>
        </>
      )}
    </Drawer>
  )
}
