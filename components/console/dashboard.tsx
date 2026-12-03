"use client"

/**
 * The first page after login. Every panel loads its own data and is shown only with the right permission:
 *   customers  GET /customers            arki.customers.customer.read
 *   services   GET /services             arki.services.service.read
 *   users      GET /users                arki.identity.user.read
 *   activity   GET /audit-logs           arki.identity.audit-log.read
 * Counts use page_size=1 and read `total`, so they stay cheap with 50,000 customers.
 */

import type { ReactNode } from "react"
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  Droplets,
  FileSpreadsheet,
  KeyRound,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
  Users,
} from "lucide-react"

import { API_BASE, type AuditLog, type Customer, type Page, type Service } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { describeAction, fiscalYearName, formatNumber, formatPhone, greeting, longDate, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

const P = {
  customers: "arki.customers.customer.read",
  services: "arki.services.service.read",
  users: "arki.identity.user.read",
  audit: "arki.identity.audit-log.read",
}

// --- small building blocks ------------------------------------------------------------------------------

function Skel({ w = "100%", h = 14 }: { w?: number | string; h?: number }) {
  return <span className="ax-skel" style={{ width: w, height: h }} />
}

function Kpi({
  label,
  icon,
  tone,
  value,
  foot,
  loading,
}: {
  label: string
  icon: ReactNode
  tone?: "leaf" | "ink"
  value: string | null
  foot: ReactNode
  loading: boolean
}) {
  return (
    <div className="ax-card ax-kpi">
      <div className="ax-kpi-top">
        <span className="ax-kpi-label">{label}</span>
        <span className={"ax-kpi-icon" + (tone ? " " + tone : "")}>{icon}</span>
      </div>
      <div className="ax-kpi-value">{loading ? <Skel w={90} h={34} /> : (value ?? "—")}</div>
      <div className="ax-kpi-foot">{loading ? <Skel w={140} h={12} /> : foot}</div>
    </div>
  )
}

function Panel({
  title,
  sub,
  action,
  children,
}: {
  title: string
  sub?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="ax-card">
      <div className="ax-panel-head">
        <div>
          <h2 className="ax-panel-title">{title}</h2>
          {sub && <p className="ax-panel-sub">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="ax-empty">
      <strong>{title}</strong>
      {text}
    </div>
  )
}

const TYPE_LABEL: Record<Customer["type"], string> = {
  individual: "Individual",
  business: "Business",
  government: "Government",
  ngo: "NGO",
}

// --- page -----------------------------------------------------------------------------------------------

export function Dashboard() {
  const { user, can } = useAuth()

  const customers = useApi<Page<Customer>>(can(P.customers) ? "/customers" : null, { page_size: 6 })
  const activeCustomers = useApi<Page<Customer>>(can(P.customers) ? "/customers" : null, {
    status: "active",
    page_size: 1,
  })
  const leads = useApi<Page<Customer>>(can(P.customers) ? "/customers" : null, { status: "lead", page_size: 1 })
  const services = useApi<Page<Service>>(can(P.services) ? "/services" : null, { page_size: 100 })
  const staff = useApi<Page<unknown>>(can(P.users) ? "/users" : null, { user_type: "staff", page_size: 1 })
  const audit = useApi<Page<AuditLog>>(can(P.audit) ? "/audit-logs" : null, { page_size: 7 })

  if (!user) return null
  const now = new Date()
  const serviceList = services.data?.items ?? []
  const activeServices = serviceList.filter((s) => s.is_active)
  const withForms = activeServices.filter((s) => s.form_version !== null).length
  const role = user.roles[0]?.name ?? "Staff"

  return (
    <>
      {user.must_change_password && (
        <div className="ax-notice" role="status">
          <TriangleAlert />
          <span>
            Your password was set by an administrator. Please change it soon (profile settings are coming; until then
            use <b>POST /me/security/password/change</b> in the API documentation).
          </span>
        </div>
      )}

      {/* hero ------------------------------------------------------------------------------------------ */}
      <section className="ax-hero">
        <div className="ax-hero-inner">
          <div>
            <span className="ax-hero-kicker">
              <ShieldCheck size={14} /> {role}
            </span>
            <h1 className="ax-hero-title">
              {greeting(now)}, <em>{user.first_name}</em>
            </h1>
            <p className="ax-hero-text">
              Here is how Arki is doing today: customers, services and the latest changes across the platform.
            </p>
            <div className="ax-hero-meta">
              <span className="ax-hero-pill">
                <CalendarDays /> {longDate(now)}
              </span>
              <span className="ax-hero-pill">
                <BookOpen /> {fiscalYearName(now)}
              </span>
              {user.last_login_at && (
                <span className="ax-hero-pill">
                  <KeyRound /> Signed in {timeAgo(user.last_login_at, now)}
                </span>
              )}
            </div>
          </div>
          <div className="ax-hero-art" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/arki-logo.png" alt="" />
          </div>
        </div>
      </section>

      {/* KPIs ------------------------------------------------------------------------------------------ */}
      <div className="ax-grid kpis">
        {can(P.customers) && (
          <Kpi
            label="Customers"
            icon={<Users />}
            value={customers.data ? formatNumber(customers.data.total) : null}
            loading={customers.loading}
            foot={
              <>
                <b>{formatNumber(activeCustomers.data?.total ?? 0)}</b> active ·{" "}
                <b>{formatNumber(leads.data?.total ?? 0)}</b> leads
              </>
            }
          />
        )}
        {can(P.services) && (
          <Kpi
            label="Active services"
            icon={<Droplets />}
            tone="leaf"
            value={services.data ? String(activeServices.length) : null}
            loading={services.loading}
            foot={
              <>
                <b>{withForms}</b> with a booking form
              </>
            }
          />
        )}
        {can(P.users) && (
          <Kpi
            label="Staff accounts"
            icon={<ShieldCheck />}
            tone="ink"
            value={staff.data ? formatNumber(staff.data.total) : null}
            loading={staff.loading}
            foot="People with console access"
          />
        )}
        {can(P.audit) && (
          <Kpi
            label="Recorded changes"
            icon={<Activity />}
            value={audit.data ? formatNumber(audit.data.total) : null}
            loading={audit.loading}
            foot={
              audit.data?.items[0] ? (
                <>
                  Last change <b>{timeAgo(audit.data.items[0].at, now)}</b>
                </>
              ) : (
                "Nothing recorded yet"
              )
            }
          />
        )}
      </div>

      <div className="ax-grid main">
        {/* left column --------------------------------------------------------------------------------- */}
        <div className="ax-stack">
          {can(P.customers) && (
            <Panel
              title="Latest customers"
              sub="The six most recently added"
              action={<span className="ax-badge plain blue">{formatNumber(customers.data?.total ?? 0)} total</span>}
            >
              {customers.loading ? (
                <div style={{ padding: "6px 22px 22px", display: "grid", gap: 14 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <Skel key={i} h={20} />
                  ))}
                </div>
              ) : customers.error ? (
                <Empty title="Could not load customers" text={customers.error.message} />
              ) : customers.data?.items.length ? (
                <div className="ax-table-wrap">
                  <table className="ax-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th className="ax-hide-sm">Phone</th>
                        <th className="ax-hide-sm">Location</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.data.items.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <div className="ax-cell-main">{c.name}</div>
                            <div className="ax-cell-sub ax-mono">
                              {c.code} · {TYPE_LABEL[c.type]}
                            </div>
                          </td>
                          <td className="ax-hide-sm ax-mono">{formatPhone(c.phone)}</td>
                          <td className="ax-hide-sm">{[c.subcity, c.city].filter(Boolean).join(", ") || "—"}</td>
                          <td>
                            <span className={"ax-badge " + c.status}>{c.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty
                  title="No customers yet"
                  text="Add the first one with POST /customers or import a CSV file."
                />
              )}
            </Panel>
          )}

          {can(P.services) && (
            <Panel title="Service catalogue" sub="What customers can book on the website">
              {services.loading ? (
                <div style={{ padding: "6px 22px 22px", display: "grid", gap: 14 }}>
                  {[0, 1, 2].map((i) => (
                    <Skel key={i} h={36} />
                  ))}
                </div>
              ) : services.error ? (
                <Empty title="Could not load services" text={services.error.message} />
              ) : serviceList.length ? (
                serviceList.map((s) => (
                  <div className="ax-svc" key={s.id}>
                    <span className="ax-svc-icon">
                      <Droplets />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="ax-svc-name">{s.short_name.en}</div>
                      <div className="ax-svc-meta">
                        {s.form_version ? `Booking form v${s.form_version}` : "No booking form yet"}
                        {s.is_recurring && s.default_interval_days
                          ? ` · repeats every ${s.default_interval_days} days`
                          : ""}
                      </div>
                    </div>
                    <span className={"ax-svc-right ax-badge " + (s.is_active ? "active" : "inactive")}>
                      {s.is_active ? "Live" : "Hidden"}
                    </span>
                  </div>
                ))
              ) : (
                <Empty title="No services yet" text="Run `make seed` in the backend to load the website services." />
              )}
            </Panel>
          )}
        </div>

        {/* right column -------------------------------------------------------------------------------- */}
        <div className="ax-stack">
          <Panel title="Quick actions" sub="Shortcuts for today">
            <div className="ax-actions">
              <a className="ax-action" href={`${API_BASE}/docs#/Customers`} target="_blank" rel="noreferrer">
                <UserPlus />
                New customer
                <span>Opens the API for now</span>
              </a>
              <a className="ax-action" href={`${API_BASE}/docs#/Customers`} target="_blank" rel="noreferrer">
                <FileSpreadsheet />
                Import customers
                <span>CSV, checked first</span>
              </a>
              <a className="ax-action" href={`${API_BASE}/docs#/Services`} target="_blank" rel="noreferrer">
                <Droplets />
                Edit a booking form
                <span>Saved as a new version</span>
              </a>
              <a className="ax-action" href="/" target="_blank" rel="noreferrer">
                <Building2 />
                Public website
                <span>See what customers see</span>
              </a>
            </div>
          </Panel>

          {can(P.audit) && (
            <Panel
              title="Recent activity"
              sub="From the audit log"
              action={
                <a className="ax-link" href={`${API_BASE}/docs#/Audit`} target="_blank" rel="noreferrer">
                  All <ArrowUpRight />
                </a>
              }
            >
              {audit.loading ? (
                <div style={{ padding: "6px 22px 22px", display: "grid", gap: 16 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <Skel key={i} h={28} />
                  ))}
                </div>
              ) : audit.error ? (
                <Empty title="Could not load activity" text={audit.error.message} />
              ) : audit.data?.items.length ? (
                <ol className="ax-timeline">
                  {audit.data.items.map((a) => {
                    const verb = a.action.split(".").pop() ?? ""
                    const tone = ["create", "import", "seed", "activate"].includes(verb)
                      ? " leaf"
                      : ["delete", "deactivate", "merge"].includes(verb)
                        ? " grey"
                        : ""
                    return (
                      <li className="ax-tl-item" key={a.id}>
                        <span className={"ax-tl-dot" + tone} />
                        <div>
                          <div className="ax-tl-text">{describeAction(a.action)}</div>
                          <div className="ax-tl-time">{timeAgo(a.at, now)}</div>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              ) : (
                <Empty title="Quiet so far" text="Changes made in the console will appear here." />
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
