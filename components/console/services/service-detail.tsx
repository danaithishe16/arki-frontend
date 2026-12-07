"use client"

/**
 * /services/view?id=<uuid>&tab=overview|prices|form — one service.
 *
 * GET /services/{id}; Edit → PUT /services/{id}; Show/Hide on the website → POST /services/{id}/activate or
 * /deactivate (arki.services.service.update). The Prices tab is price-list.tsx, the Booking form tab is
 * form-builder.tsx. The tab lives in the URL so a link (e.g. from the audit log) opens the right one.
 */

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, CheckCircle2, Eye, EyeOff, ExternalLink, Loader2, Pencil, Repeat } from "lucide-react"

import { useCrumb } from "@/components/console/breadcrumbs"
import { FormBuilder } from "@/components/console/services/form-builder"
import { PriceList } from "@/components/console/services/price-list"
import { ServiceForm } from "@/components/console/services/service-form"
import { Empty, PageHeader, Panel, SkelRows } from "@/components/console/ui"
import { api, ApiError, type LocalizedText, type Service } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { timeAgo } from "@/lib/format"
import { CATEGORY_LABEL, intervalLabel, SERVICE_PERMS } from "@/lib/services"
import { useApi } from "@/lib/use-api"

const TABS = [
  ["overview", "Overview"],
  ["prices", "Prices"],
  ["form", "Booking form"],
] as const
type Tab = (typeof TABS)[number][0]

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ax-info">
      <dt>{label}</dt>
      <dd>{children || <span className="ax-faint">—</span>}</dd>
    </div>
  )
}

/** English line with the Amharic under it, when there is one. */
function Both({ text }: { text: LocalizedText | null }) {
  if (!text) return <span className="ax-faint">—</span>
  return (
    <>
      {text.en}
      {text.am && (
        <span className="ax-am" lang="am">
          {text.am}
        </span>
      )}
    </>
  )
}

export function ServiceDetail() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const id = params.get("id")
  const tab = (TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "overview") as Tab
  const justCreated = params.get("created") === "1"

  const service = useApi<Service>(id ? `/services/${id}` : null)
  useCrumb(service.data?.short_name.en)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canEdit = can(SERVICE_PERMS.update)

  function setTab(next: Tab) {
    const q = new URLSearchParams(params.toString())
    q.delete("created")
    if (next === "overview") q.delete("tab")
    else q.set("tab", next)
    router.replace(`${pathname}?${q.toString()}`, { scroll: false })
  }

  if (!id || (service.error && service.error.status === 404)) {
    return (
      <section className="ax-card">
        <Empty
          title="Service not found"
          text="It may have been removed, or the link is wrong."
          action={
            <Link className="ax-btn ghost" href="/services">
              <ArrowLeft /> All services
            </Link>
          }
        />
      </section>
    )
  }
  if (service.error) return <Empty title="Could not load the service" text={service.error.message} />
  if (!service.data) return <SkelRows rows={6} h={28} />

  const s = service.data

  async function setActive(active: boolean) {
    if (
      !active &&
      !window.confirm(`Hide "${s.short_name.en}" from the website? Existing requests and invoices are not affected.`)
    )
      return
    setBusy(true)
    setError(null)
    try {
      await api(`/services/${s.id}/${active ? "activate" : "deactivate"}`, { method: "POST" })
      service.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Link href="/services" className="ax-back-link">
        <ArrowLeft /> All services
      </Link>

      <PageHeader
        eyebrow={
          <>
            <span className="ax-mono">{s.code}</span> · {CATEGORY_LABEL[s.category] ?? s.category}
          </>
        }
        title={
          <span className="ax-title-row">
            {s.short_name.en}
            <span className={"ax-badge " + (s.is_active ? "active" : "inactive")}>
              {s.is_active ? "On the website" : "Hidden"}
            </span>
          </span>
        }
        sub={`Added ${timeAgo(s.created_at)} · updated ${timeAgo(s.updated_at)}`}
        actions={
          canEdit && (
            <>
              <button type="button" className="ax-btn ghost" onClick={() => setActive(!s.is_active)} disabled={busy}>
                {busy ? <Loader2 className="ax-spin" /> : s.is_active ? <EyeOff /> : <Eye />}
                {s.is_active ? "Hide from website" : "Show on website"}
              </button>
              <button type="button" className="ax-btn" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </button>
            </>
          )
        }
      />

      {justCreated && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 />
          <span>
            Service created. Next: add its <b>prices</b> and the <b>booking form</b> customers fill in.
          </span>
        </div>
      )}
      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="ax-tabs ax-page-tabs" role="tablist" aria-label="Service sections">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "on" : ""}
            onClick={() => setTab(key)}
          >
            {label}
            {key === "form" && s.form_version && <span className="ax-tab-count">v{s.form_version}</span>}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="ax-grid detail">
          <div className="ax-stack">
            <Panel
              title="On the website"
              sub="The service's title, summary and lists, as visitors read them"
              action={
                s.is_active && (
                  <a className="ax-btn ghost sm" href="/#services" target="_blank" rel="noreferrer">
                    <ExternalLink /> Open website
                  </a>
                )
              }
            >
              <dl className="ax-info-grid one">
                <Info label="Full name">
                  <Both text={s.name} />
                </Info>
                <Info label="Summary">{s.summary && <Both text={s.summary} />}</Info>
              </dl>
              <div className="ax-svc-lists">
                <div>
                  <span className="ax-label">What we provide</span>
                  {s.provides.length ? (
                    <ul>
                      {s.provides.map((x, i) => (
                        <li key={i}>
                          <Both text={x} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ax-faint">Nothing listed</p>
                  )}
                </div>
                <div>
                  <span className="ax-label">Benefits</span>
                  {s.benefits.length ? (
                    <ul>
                      {s.benefits.map((x, i) => (
                        <li key={i}>
                          <Both text={x} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ax-faint">Nothing listed</p>
                  )}
                </div>
              </div>
            </Panel>
          </div>
          <div className="ax-stack">
            <Panel title="Details">
              <dl className="ax-info-grid one">
                <Info label="Code">
                  <span className="ax-mono">{s.code}</span>
                </Info>
                <Info label="Category">{CATEGORY_LABEL[s.category] ?? s.category}</Info>
                <Info label="Repeats">
                  {s.is_recurring ? (
                    <span className="ax-svc-repeat">
                      <Repeat aria-hidden="true" /> {intervalLabel(s.default_interval_days)}
                    </span>
                  ) : (
                    "One-off"
                  )}
                </Info>
                <Info label="Order on the website">{String(s.display_order)}</Info>
                <Info label="Booking form">
                  {s.form_version ? (
                    <button type="button" className="ax-link-btn" onClick={() => setTab("form")}>
                      Version {s.form_version}
                    </button>
                  ) : (
                    <button type="button" className="ax-link-btn" onClick={() => setTab("form")}>
                      None yet — add one
                    </button>
                  )}
                </Info>
              </dl>
            </Panel>
          </div>
        </div>
      )}

      {tab === "prices" && <PriceList serviceId={s.id} canEdit={can(SERVICE_PERMS.prices)} />}

      {tab === "form" && (
        <FormBuilder
          serviceId={s.id}
          canEdit={can(SERVICE_PERMS.form)}
          onSaved={(v) => v !== s.form_version && service.reload()}
        />
      )}

      <ServiceForm
        open={editing}
        service={s}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          service.reload()
        }}
      />
    </>
  )
}
