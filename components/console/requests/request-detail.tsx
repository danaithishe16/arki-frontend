"use client"

/**
 * /requests/view?id=<uuid> — one service request.
 *
 * GET /service-requests/{id} and GET /service-requests/{id}/timeline. Status buttons (…service-request.update)
 * open StatusDrawer; Edit opens EditDrawer; "Assign to" uses POST /{id}/assign (…service-request.assign) with
 * the list from GET /service-requests/assignees; notes are added with POST /{id}/notes.
 * The answers are shown with the question labels of the form version the request was made with.
 */

import { useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Globe2,
  Loader2,
  Pencil,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react"

import { useCrumb } from "@/components/console/breadcrumbs"
import { EditDrawer, StatusDrawer } from "@/components/console/requests/request-edit"
import { StatusPill } from "@/components/console/requests/request-list"
import { Empty, PageHeader, Panel, SkelRows } from "@/components/console/ui"
import { api, ApiError, type PersonRef, type RequestEvent, type RequestStatus, type ServiceRequest } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatPhone, timeAgo } from "@/lib/format"
import {
  answerText,
  CHANNEL_LABEL,
  dayText,
  moveLabel,
  NEXT_STATUS,
  PRIORITY_LABEL,
  REQUEST_PERMS,
  STATUS_LABEL,
} from "@/lib/requests"
import { t } from "@/lib/services"
import { useApi } from "@/lib/use-api"

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ax-info">
      <dt>{label}</dt>
      <dd>{children || <span className="ax-faint">—</span>}</dd>
    </div>
  )
}

const MOVE_ICON: Record<RequestStatus, ReactNode> = {
  scheduled: <CalendarCheck />,
  completed: <CheckCircle2 />,
  cancelled: <XCircle />,
  new: <RotateCcw />,
}

/** One timeline line as a sentence. */
function eventText(e: RequestEvent): string {
  const d = e.data ?? {}
  switch (e.kind) {
    case "created":
      return e.actor_id ? "Request created" : "Booked on the website"
    case "status":
      if (e.to_status === "scheduled")
        return `${e.from_status === "scheduled" ? "Moved to" : "Scheduled for"} ${dayText(String(d.scheduled_date ?? ""))}`
      if (e.to_status === "completed") return "Marked as done"
      if (e.to_status === "cancelled") return "Cancelled"
      if (e.to_status === "new") return e.from_status === "cancelled" ? "Reopened" : "Unscheduled"
      return `${STATUS_LABEL[e.from_status ?? "new"]} → ${STATUS_LABEL[e.to_status ?? "new"]}`
    case "assigned":
      return d.name ? `Assigned to ${d.name}` : "No longer assigned"
    case "updated": {
      const names = Array.isArray(d.fields) ? (d.fields as string[]).map((f) => f.replace(/_/g, " ")) : []
      return names.length ? `Changed: ${names.join(", ")}` : "Details changed"
    }
    default:
      return "Note"
  }
}

const DOT: Record<RequestEvent["kind"], string> = {
  created: "",
  status: "leaf",
  assigned: "",
  note: "grey",
  updated: "grey",
}

export function RequestDetail() {
  const { can } = useAuth()
  const params = useSearchParams()
  const id = params.get("id")
  const justCreated = params.get("created") === "1"

  const req = useApi<ServiceRequest>(id ? `/service-requests/${id}` : null)
  const timeline = useApi<RequestEvent[]>(id ? `/service-requests/${id}/timeline` : null)
  const canUpdate = can(REQUEST_PERMS.update)
  const canAssign = can(REQUEST_PERMS.assign)
  const staff = useApi<PersonRef[]>(canAssign ? "/service-requests/assignees" : null)
  useCrumb(req.data?.number)

  const [moveTo, setMoveTo] = useState<RequestStatus | null>(null)
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [note, setNote] = useState("")
  const [noting, setNoting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!id || (req.error && req.error.status === 404)) {
    return (
      <section className="ax-card">
        <Empty
          title="Request not found"
          text="It may have been removed, or the link is wrong."
          action={
            <Link className="ax-btn ghost" href="/requests">
              <ArrowLeft /> All requests
            </Link>
          }
        />
      </section>
    )
  }
  if (req.error) return <Empty title="Could not load the request" text={req.error.message} />
  if (!req.data) return <SkelRows rows={6} h={28} />

  const r = req.data
  const open = r.status === "new" || r.status === "scheduled"
  const fields = r.form?.fields ?? []
  const known = new Set(fields.map((f) => f.key))
  const extra = Object.entries(r.answers).filter(([k]) => !known.has(k))
  const webContactDiffers =
    r.channel === "web" &&
    (r.contact_name !== r.customer.name || (r.contact_email && r.contact_email !== r.customer.email))

  function refresh() {
    req.reload()
    timeline.reload()
  }

  async function assign(userId: string) {
    setAssigning(true)
    setError(null)
    try {
      await api(`/service-requests/${r.id}/assign`, { method: "POST", body: { user_id: userId || null } })
      refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    } finally {
      setAssigning(false)
    }
  }

  async function addNote(e: FormEvent) {
    e.preventDefault()
    if (!note.trim()) return
    setNoting(true)
    setError(null)
    try {
      await api(`/service-requests/${r.id}/notes`, { method: "POST", body: { note: note.trim() } })
      setNote("")
      timeline.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    } finally {
      setNoting(false)
    }
  }

  return (
    <>
      <Link href="/requests" className="ax-back-link">
        <ArrowLeft /> All requests
      </Link>

      <PageHeader
        eyebrow={
          <>
            <span className="ax-mono">{r.number}</span> · {CHANNEL_LABEL[r.channel]}
          </>
        }
        title={
          <span className="ax-title-row">
            {t(r.service.short_name)}
            <StatusPill status={r.status} />
            {r.priority === "urgent" && (
              <span className="ax-req-flag urgent big">
                <AlertTriangle aria-hidden="true" /> Urgent
              </span>
            )}
          </span>
        }
        sub={`For ${r.customer.name} · received ${timeAgo(r.created_at)}`}
        actions={
          canUpdate && (
            <>
              {NEXT_STATUS[r.status].map((to) => (
                <button
                  key={to}
                  type="button"
                  className={
                    "ax-btn" + (to === "completed" || (to === "scheduled" && r.status === "new") ? "" : " ghost")
                  }
                  onClick={() => setMoveTo(to)}
                >
                  {MOVE_ICON[to]} {moveLabel(r.status, to)}
                </button>
              ))}
              {open && (
                <button type="button" className="ax-btn ghost" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </button>
              )}
            </>
          )
        }
      />

      {justCreated && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 />
          <span>
            Request <b>{r.number}</b> created. Next: schedule the visit and assign who handles it.
          </span>
        </div>
      )}
      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}
      {r.status === "cancelled" && r.cancel_reason && (
        <div className="ax-notice warn" role="status" style={{ marginBottom: 18 }}>
          <XCircle />
          <span>
            <b>Cancelled:</b> {r.cancel_reason}
          </span>
        </div>
      )}

      <div className="ax-grid detail">
        <div className="ax-stack">
          <Panel
            title="What the customer asked for"
            sub={r.form_version ? `Booking form version ${r.form_version}` : "This service had no booking form"}
          >
            {fields.length || extra.length ? (
              <dl className="ax-info-grid one">
                {fields.map((f) => (
                  <Info key={f.key} label={t(f.label)}>
                    {answerText(f, r.answers[f.key])}
                  </Info>
                ))}
                {extra.map(([k, v]) => (
                  <Info key={k} label={k.replace(/_/g, " ")}>
                    {Array.isArray(v) ? v.join(", ") : String(v ?? "")}
                  </Info>
                ))}
              </dl>
            ) : (
              <p className="ax-panel-empty">No answers.</p>
            )}
            {r.notes && (
              <div className="ax-req-notes">
                <span className="ax-label">Staff notes</span>
                <p>{r.notes}</p>
              </div>
            )}
          </Panel>

          <Panel title="Timeline" sub="Every change to this request, oldest first">
            {timeline.loading && !timeline.data ? (
              <SkelRows rows={3} />
            ) : (
              <ol className="ax-timeline">
                {(timeline.data ?? []).map((e) => (
                  <li key={e.id} className="ax-tl-item">
                    <span className={"ax-tl-dot " + DOT[e.kind]} aria-hidden="true" />
                    <div style={{ minWidth: 0 }}>
                      <div className="ax-tl-text">{eventText(e)}</div>
                      {e.note && <p className="ax-tl-note">{e.note}</p>}
                      <div className="ax-tl-time">
                        {e.actor_name ?? (e.actor_id ? "Someone" : "Website")} ·{" "}
                        <span title={new Date(e.at).toLocaleString("en-GB")}>{timeAgo(e.at)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {canUpdate && (
              <form className="ax-note-form" onSubmit={addNote}>
                <label className="ax-sr-only" htmlFor="rq-note">
                  Add a note
                </label>
                <textarea
                  id="rq-note"
                  className="ax-input plain"
                  rows={2}
                  maxLength={2000}
                  placeholder="Add a note — a call with the customer, something the team should know…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <button type="submit" className="ax-btn ghost sm" disabled={noting || !note.trim()}>
                  {noting ? <Loader2 className="ax-spin" /> : <Send />} Add note
                </button>
              </form>
            )}
          </Panel>
        </div>

        <div className="ax-stack">
          <Panel title="Handling">
            <dl className="ax-info-grid one">
              <Info label="Status">
                <StatusPill status={r.status} />
              </Info>
              <Info label="Visit date">
                {r.scheduled_date ? (
                  <b>{dayText(r.scheduled_date)}</b>
                ) : (
                  <span className="ax-faint">Not scheduled</span>
                )}
              </Info>
              <Info label="Customer prefers">{dayText(r.requested_date)}</Info>
              {r.completed_at && <Info label="Done">{new Date(r.completed_at).toLocaleString("en-GB")}</Info>}
              <Info label="Assigned to">
                {canAssign && open ? (
                  <span className="ax-assign">
                    <select
                      className="ax-select"
                      value={r.assigned?.id ?? ""}
                      onChange={(e) => assign(e.target.value)}
                      disabled={assigning}
                      aria-label="Assign to"
                    >
                      <option value="">Nobody</option>
                      {r.assigned && !(staff.data ?? []).some((u) => u.id === r.assigned!.id) && (
                        <option value={r.assigned.id}>{r.assigned.name}</option>
                      )}
                      {(staff.data ?? []).map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    {assigning && <Loader2 className="ax-spin" />}
                  </span>
                ) : (
                  (r.assigned?.name ?? <span className="ax-faint">Nobody</span>)
                )}
              </Info>
              <Info label="Priority">{PRIORITY_LABEL[r.priority]}</Info>
              <Info label="Came in by">
                {r.channel === "web" ? (
                  <span className="ax-req-flag web">
                    <Globe2 aria-hidden="true" /> Website booking
                  </span>
                ) : (
                  `${CHANNEL_LABEL[r.channel]}${r.created_by_name ? ` · ${r.created_by_name}` : ""}`
                )}
              </Info>
            </dl>
          </Panel>

          <Panel
            title="Customer"
            action={
              <Link className="ax-btn ghost sm" href={`/customers/view?id=${r.customer.id}`}>
                Open
              </Link>
            }
          >
            <dl className="ax-info-grid one">
              <Info label="Name">
                {r.customer.name}
                {r.customer.status === "lead" && <span className="ax-badge lead plain ax-inline-badge">Lead</span>}
              </Info>
              <Info label="Code">
                <span className="ax-mono">{r.customer.code}</span>
              </Info>
              <Info label="Phone">
                <a className="ax-mono" href={`tel:${r.customer.phone}`}>
                  {formatPhone(r.customer.phone)}
                </a>
              </Info>
              <Info label="Email">{r.customer.email}</Info>
              {webContactDiffers && (
                <Info label="Typed in the booking">
                  {[r.contact_name, r.contact_phone && formatPhone(r.contact_phone), r.contact_email]
                    .filter(Boolean)
                    .join(" · ")}
                </Info>
              )}
              <Info label="Site">
                {r.site ? (
                  <>
                    {r.site.name}
                    <span className="ax-am">
                      {[r.site.address_line, r.site.woreda && `Woreda ${r.site.woreda}`, r.site.subcity, r.site.city]
                        .filter(Boolean)
                        .join(", ")}
                      {r.site.landmark ? ` · near ${r.site.landmark}` : ""}
                    </span>
                  </>
                ) : (
                  <span className="ax-faint">Not chosen</span>
                )}
              </Info>
            </dl>
          </Panel>
        </div>
      </div>

      <StatusDrawer
        request={r}
        to={moveTo}
        onClose={() => setMoveTo(null)}
        onSaved={() => {
          setMoveTo(null)
          refresh()
        }}
      />
      <EditDrawer
        request={r}
        open={editing}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false)
          refresh()
        }}
      />
    </>
  )
}
