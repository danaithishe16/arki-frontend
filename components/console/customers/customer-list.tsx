"use client"

/**
 * /customers — search, filter and page through customers.
 *
 * GET /customers?q=&type=&status=&page=&page_size=20 (backend customers router). The filters live in the URL
 * (?q=hotel&status=lead&page=2) so Back, refresh and a shared link keep the same view.
 * Buttons: "New customer" needs arki.customers.customer.create, "Export CSV" needs ...customer.export.
 */

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Download, Loader2, Plus, Search, X } from "lucide-react"

import { CustomerForm } from "@/components/console/customers/customer-form"
import { Empty, PageHeader, Pagination, SkelRows, StatusBadge } from "@/components/console/ui"
import { apiBlob, ApiError, type Customer, type CustomerStatus, type CustomerType, type Page } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { CUSTOMER_PERMS, CUSTOMER_TYPE_LABEL, placeLine } from "@/lib/customers"
import { formatNumber, formatPhone, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 20
const STATUSES: ("" | CustomerStatus)[] = ["", "active", "lead", "inactive"]
const STATUS_TAB = { "": "All", active: "Active", lead: "Leads", inactive: "Inactive" }

export function CustomerList() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get("q") ?? ""
  const type = (params.get("type") ?? "") as "" | CustomerType
  const status = (params.get("status") ?? "") as "" | CustomerStatus
  const page = Math.max(1, Number(params.get("page")) || 1)
  const creating = params.get("new") === "1"

  /** Change some URL values; a new search or filter goes back to page 1 (opening the form does not). */
  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if (["q", "type", "status"].some((key) => key in changes)) next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router],
  )

  // The search box updates the URL 350 ms after typing stops (one request, not one per key).
  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => setParams({ q: search.trim() || null }), 350)
    return () => clearTimeout(timer)
  }, [search, q, setParams])

  const list = useApi<Page<Customer>>("/customers", {
    q: q || null,
    type: type || null,
    status: status || null,
    page,
    page_size: PAGE_SIZE,
  })

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  async function exportCsv() {
    setExporting(true)
    setExportError(null)
    try {
      const blob = await apiBlob("/customers/export", {
        query: { q: q || null, type: type || null, status: status || null },
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setExportError(err instanceof ApiError ? err.message : "Export failed.")
    } finally {
      setExporting(false)
    }
  }

  const filtered = !!(q || type || status)
  const items = list.data?.items ?? []

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Customers"
        sub="Everyone Arki serves: households, businesses, government offices and NGOs."
        actions={
          <>
            {can(CUSTOMER_PERMS.export) && (
              <button type="button" className="ax-btn ghost" onClick={exportCsv} disabled={exporting}>
                {exporting ? <Loader2 className="ax-spin" /> : <Download />} Export CSV
              </button>
            )}
            {can(CUSTOMER_PERMS.create) && (
              <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
                <Plus /> New customer
              </button>
            )}
          </>
        }
      />

      {exportError && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 16 }}>
          <X />
          <span>{exportError}</span>
        </div>
      )}

      <section className="ax-card">
        <div className="ax-toolbar">
          <div className="ax-tabs" role="tablist" aria-label="Status">
            {STATUSES.map((s) => (
              <button
                key={s || "all"}
                type="button"
                role="tab"
                aria-selected={status === s}
                className={status === s ? "on" : ""}
                onClick={() => setParams({ status: s || null })}
              >
                {STATUS_TAB[s]}
              </button>
            ))}
          </div>
          <div className="ax-toolbar-right">
            <div className="ax-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Name, code, phone, email or TIN"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search customers"
              />
            </div>
            <select
              className="ax-select"
              value={type}
              onChange={(e) => setParams({ type: e.target.value || null })}
              aria-label="Customer type"
            >
              <option value="">All types</option>
              {(Object.keys(CUSTOMER_TYPE_LABEL) as CustomerType[]).map((t) => (
                <option key={t} value={t}>
                  {CUSTOMER_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {list.loading && !list.data ? (
          <SkelRows rows={6} h={22} />
        ) : list.error ? (
          <Empty title="Could not load customers" text={list.error.message} />
        ) : items.length === 0 ? (
          filtered ? (
            <Empty
              title="No customers match"
              text="Try another search or clear the filters."
              action={
                <button
                  type="button"
                  className="ax-btn ghost"
                  onClick={() => setParams({ q: null, type: null, status: null })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <Empty
              title="No customers yet"
              text="Add the first customer, or import a CSV file from the API documentation."
              action={
                can(CUSTOMER_PERMS.create) && (
                  <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
                    <Plus /> New customer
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
                  <th>Customer</th>
                  <th className="ax-hide-sm">Phone</th>
                  <th className="ax-hide-md">Location</th>
                  <th className="ax-hide-md">Added</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="ax-row-click" onClick={() => router.push(`/customers/view?id=${c.id}`)}>
                    <td>
                      <Link
                        className="ax-cell-main ax-row-link"
                        href={`/customers/view?id=${c.id}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {c.name}
                      </Link>
                      <div className="ax-cell-sub ax-mono">
                        {c.code} · {CUSTOMER_TYPE_LABEL[c.type]}
                      </div>
                    </td>
                    <td className="ax-hide-sm ax-mono">{formatPhone(c.phone)}</td>
                    <td className="ax-hide-md">{placeLine(c) || "—"}</td>
                    <td className="ax-hide-md ax-cell-sub">{timeAgo(c.created_at)}</td>
                    <td>
                      <StatusBadge status={c.status} />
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

      <CustomerForm
        open={creating}
        customer={null}
        onClose={() => setParams({ new: null })}
        onSaved={(c) => router.push(`/customers/view?id=${c.id}&created=1`)}
      />
    </>
  )
}
