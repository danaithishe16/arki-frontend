"use client"

/**
 * /services — the service catalogue: what customers can book on the website.
 *
 * GET /services?q=&category=&is_active=&page=&page_size=20 (arki.services.service.read). Filters live in the
 * URL like the other lists. "New service" (?new=1) needs arki.services.service.create.
 * Active services appear on the website (GET /public/services), in "Order on the website" order.
 */

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ClipboardList, Plus, Repeat, Search } from "lucide-react"

import { ServiceForm } from "@/components/console/services/service-form"
import { Empty, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import type { Page, Service, ServiceCategory } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { timeAgo } from "@/lib/format"
import { CATEGORY_LABEL, intervalLabel, SERVICE_PERMS } from "@/lib/services"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 20
const TABS = [
  ["", "All"],
  ["true", "On the website"],
  ["false", "Hidden"],
] as const

export function ServiceList() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get("q") ?? ""
  const category = (params.get("category") ?? "") as "" | ServiceCategory
  const active = params.get("active") ?? ""
  const page = Math.max(1, Number(params.get("page")) || 1)
  const creating = params.get("new") === "1"

  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if (["q", "category", "active"].some((key) => key in changes)) next.delete("page")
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

  const list = useApi<Page<Service>>("/services", {
    q: q || null,
    category: category || null,
    is_active: active || null,
    page,
    page_size: PAGE_SIZE,
  })

  const filtered = !!(q || category || active)
  const items = list.data?.items ?? []

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Services"
        sub="What customers can book on the website: descriptions, prices and the booking form for each service."
        actions={
          can(SERVICE_PERMS.create) && (
            <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
              <Plus /> New service
            </button>
          )
        }
      />

      <section className="ax-card">
        <div className="ax-toolbar">
          <div className="ax-tabs" role="tablist" aria-label="Shown on the website">
            {TABS.map(([value, label]) => (
              <button
                key={value || "all"}
                type="button"
                role="tab"
                aria-selected={active === value}
                className={active === value ? "on" : ""}
                onClick={() => setParams({ active: value || null })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ax-toolbar-right">
            <div className="ax-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Name or code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search services"
              />
            </div>
            <select
              className="ax-select"
              value={category}
              onChange={(e) => setParams({ category: e.target.value || null })}
              aria-label="Category"
            >
              <option value="">All categories</option>
              {(Object.keys(CATEGORY_LABEL) as ServiceCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {list.loading && !list.data ? (
          <SkelRows rows={5} h={26} />
        ) : list.error ? (
          <Empty title="Could not load services" text={list.error.message} />
        ) : items.length === 0 ? (
          filtered ? (
            <Empty
              title="No services match"
              text="Try another search or clear the filters."
              action={
                <button
                  type="button"
                  className="ax-btn ghost"
                  onClick={() => setParams({ q: null, category: null, active: null })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <Empty
              title="No services yet"
              text="Add the first service, or load the four standard ones with ‘make seed’ in the backend folder."
              action={
                can(SERVICE_PERMS.create) && (
                  <button type="button" className="ax-btn" onClick={() => setParams({ new: "1" })}>
                    <Plus /> New service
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
                  <th style={{ width: 54 }} className="ax-hide-sm">
                    Order
                  </th>
                  <th>Service</th>
                  <th className="ax-hide-md">Category</th>
                  <th className="ax-hide-sm">Booking form</th>
                  <th className="ax-hide-md">Updated</th>
                  <th>Website</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="ax-row-click" onClick={() => router.push(`/services/view?id=${s.id}`)}>
                    <td className="ax-hide-sm ax-mono ax-cell-sub">{s.display_order}</td>
                    <td>
                      <Link
                        className="ax-cell-main ax-row-link"
                        href={`/services/view?id=${s.id}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {s.short_name.en}
                      </Link>
                      <div className="ax-cell-sub">
                        <span className="ax-mono">{s.code}</span>
                        {s.is_recurring && (
                          <span className="ax-svc-repeat">
                            <Repeat aria-hidden="true" /> {intervalLabel(s.default_interval_days)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="ax-hide-md">{CATEGORY_LABEL[s.category] ?? s.category}</td>
                    <td className="ax-hide-sm">
                      {s.form_version ? (
                        <span className="ax-svc-form">
                          <ClipboardList aria-hidden="true" /> Version {s.form_version}
                        </span>
                      ) : (
                        <span className="ax-faint">No form yet</span>
                      )}
                    </td>
                    <td className="ax-hide-md ax-cell-sub">{timeAgo(s.updated_at)}</td>
                    <td>
                      <span className={"ax-badge " + (s.is_active ? "active" : "inactive")}>
                        {s.is_active ? "Shown" : "Hidden"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {list.data && list.data.total > PAGE_SIZE && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={(p) => setParams({ page: p })} />
        )}
      </section>

      <ServiceForm
        open={creating}
        service={null}
        onClose={() => setParams({ new: null })}
        onSaved={(s) => router.push(`/services/view?id=${s.id}&created=1`)}
      />
    </>
  )
}
