"use client"

/**
 * /requests — service requests from the website and from staff.
 *
 * GET /service-requests?q=&status=&service_id=&assigned_to=&mine=&page=&page_size=20 and
 * GET /service-requests/counts (numbers on the status tabs). Filters live in the URL (?status=new&mine=1).
 * "New request" (…service-request.create) opens the drawer; ?new=1&customer=<id> opens it with a customer chosen.
 */

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, Globe2, Plus, Search } from "lucide-react"

import { RequestForm } from "@/components/console/requests/request-form"
import { Empty, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import type { Page, PersonRef, RequestCounts, RequestListItem, RequestStatus, Service } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatNumber, formatPhone, timeAgo } from "@/lib/format"
import { dayText, REQUEST_PERMS, STATUS_LABEL, STATUS_TONE } from "@/lib/requests"
import { t } from "@/lib/services"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 20
const TABS: ("" | RequestStatus)[] = ["", "new", "scheduled", "completed", "cancelled"]

export function StatusPill({ status }: { status: RequestStatus }) {
  return <span className={"ax-badge " + STATUS_TONE[status]}>{STATUS_LABEL[status]}</span>
}

export function RequestList() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get("q") ?? ""
  const status = (params.get("status") ?? "") as "" | RequestStatus
  const serviceId = params.get("service") ?? ""
  const assigned = params.get("assigned") ?? ""
  const mine = params.get("mine") === "1"
  const page = Math.max(1, Number(params.get("page")) || 1)
  const creating = params.get("new") === "1"

  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if (["q", "status", "service", "assigned", "mine"].some((key) => key in changes)) next.delete("page")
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

  const list = useApi<Page<RequestListItem>>("/service-requests", {
    q: q || null,
    status: status || null,
    service_id: serviceId || null,
    assigned_to: mine ? null : assigned || null,
    mine: mine || null,
    page,
    page_size: PAGE_SIZE,
  })
  const counts = useApi<RequestCounts>("/service-requests/counts", { mine: mine || null })
  const services = useApi<Page<Service>>(can("arki.services.service.read") ? "/services" : null, { page_size: 100 })
  const staff = useApi<PersonRef[]>(can(REQUEST_PERMS.assign) ? "/service-requests/assignees" : null)

  const filtered = !!(q || status || serviceId || assigned || mine)
  const items = list.data?.items ?? []

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Service requests"
        sub="Bookings from the website and requests taken by phone or in person."
        actions={
          can(REQUEST_PERMS.create) && (
            <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
              <Plus /> New request
            </button>
          )
        }
      />

      <section className="ax-card">
        <div className="ax-toolbar">
          <div className="ax-tabs" role="tablist" aria-label="Status">
            {TABS.map((s) => (
              <button
                key={s || "all"}
                type="button"
                role="tab"
                aria-selected={status === s}
                className={status === s ? "on" : ""}
                onClick={() => setParams({ status: s || null })}
              >
                {s ? STATUS_LABEL[s] : "All"}
                {s && counts.data && counts.data[s] > 0 && (
                  <span className="ax-tab-count">{formatNumber(counts.data[s])}</span>
                )}
              </button>
            ))}
          </div>
          <div className="ax-toolbar-right ax-req-filters">
            <div className="ax-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Number, customer or phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search requests"
              />
            </div>
            {services.data && (
              <select
                className="ax-select"
                value={serviceId}
                onChange={(e) => setParams({ service: e.target.value || null })}
                aria-label="Service"
              >
                <option value="">All services</option>
                {services.data.items.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t(s.short_name)}
                  </option>
                ))}
              </select>
            )}
            <select
              className="ax-select"
              value={mine ? "mine" : assigned}
              onChange={(e) => {
                const v = e.target.value
                setParams(v === "mine" ? { mine: "1", assigned: null } : { mine: null, assigned: v || null })
              }}
              aria-label="Assigned to"
            >
              <option value="">Anyone</option>
              <option value="mine">Assigned to me</option>
              <option value="none">Not assigned</option>
              {(staff.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {list.loading && !list.data ? (
          <SkelRows rows={6} h={22} />
        ) : list.error ? (
          <Empty title="Could not load requests" text={list.error.message} />
        ) : items.length === 0 ? (
          filtered ? (
            <Empty
              title="No requests match"
              text="Try another search or clear the filters."
              action={
                <button
                  type="button"
                  className="ax-btn ghost"
                  onClick={() => setParams({ q: null, status: null, service: null, assigned: null, mine: null })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <Empty
              title="No requests yet"
              text="Bookings made on the website appear here, and staff can add requests taken by phone."
              action={
                can(REQUEST_PERMS.create) && (
                  <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
                    <Plus /> New request
                  </button>
                )
              }
            />
          )
        ) : (
          <div className={"ax-table-wrap" + (list.loading ? " ax-dim" : "")}>
            <table className="ax-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Customer</th>
                  <th className="ax-hide-md">Date</th>
                  <th className="ax-hide-sm">Assigned</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="ax-row-click" onClick={() => router.push(`/requests/view?id=${r.id}`)}>
                    <td>
                      <Link
                        className="ax-cell-main ax-row-link"
                        href={`/requests/view?id=${r.id}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {t(r.service.short_name)}
                      </Link>
                      <div className="ax-cell-sub">
                        <span className="ax-mono">{r.number}</span> · {timeAgo(r.created_at)}
                        {r.channel === "web" && (
                          <span className="ax-req-flag web" title="Booked on the website">
                            <Globe2 aria-hidden="true" /> Web
                          </span>
                        )}
                        {r.priority === "urgent" && (
                          <span className="ax-req-flag urgent">
                            <AlertTriangle aria-hidden="true" /> Urgent
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="ax-cell-main">{r.customer.name}</div>
                      <div className="ax-cell-sub ax-mono">{formatPhone(r.customer.phone)}</div>
                    </td>
                    <td className="ax-hide-md">
                      {r.scheduled_date && (r.status === "scheduled" || r.status === "completed") ? (
                        <>
                          <div className="ax-cell-main">{dayText(r.scheduled_date)}</div>
                          <div className="ax-cell-sub">Scheduled</div>
                        </>
                      ) : r.requested_date ? (
                        <>
                          <div>{dayText(r.requested_date)}</div>
                          <div className="ax-cell-sub">Customer prefers</div>
                        </>
                      ) : (
                        <span className="ax-faint">—</span>
                      )}
                    </td>
                    <td className="ax-hide-sm">{r.assigned?.name ?? <span className="ax-faint">Nobody</span>}</td>
                    <td>
                      <StatusPill status={r.status} />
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

      {list.data && (
        <p className="ax-foot-note">
          {formatNumber(list.data.total)} {filtered ? "matching" : "in total"}
        </p>
      )}

      <RequestForm
        open={creating}
        customerId={params.get("customer")}
        onClose={() => setParams({ new: null, customer: null })}
        onSaved={(r) => router.push(`/requests/view?id=${r.id}&created=1`)}
      />
    </>
  )
}
