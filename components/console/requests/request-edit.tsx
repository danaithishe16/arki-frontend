"use client"

/**
 * Two drawers for one request:
 * - StatusDrawer: POST /service-requests/{id}/status {status, note, scheduled_date} — schedule, change the date,
 *   mark done, cancel (a reason is required), reopen or unschedule.
 * - EditDrawer: PUT /service-requests/{id} {site_id, priority, requested_date, notes, answers} — only while the
 *   request is open (409 REQUEST_CLOSED otherwise). Answers are checked against the form version the request used.
 */

import { useEffect, useState, type FormEvent } from "react"
import { AlertCircle, Loader2 } from "lucide-react"

import { AnswerFields, toValues, type AnswerValues } from "@/components/console/requests/answer-fields"
import { Drawer, Field } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type RequestStatus, type ServiceRequest, type Site } from "@/lib/api"
import { placeLine } from "@/lib/customers"
import { answerErrors, cleanAnswers, dayText, moveLabel, STATUS_LABEL } from "@/lib/requests"
import { addisToday } from "@/lib/services"
import { useApi } from "@/lib/use-api"

function errorText(err: unknown, fields: Record<string, string>): string {
  if (Object.keys(fields).length) return "Please correct the fields marked in red."
  return err instanceof ApiError ? err.message : "Something went wrong."
}

export function StatusDrawer({
  request,
  to,
  onClose,
  onSaved,
}: {
  request: ServiceRequest
  /** The status to move to; null = closed. */
  to: RequestStatus | null
  onClose: () => void
  onSaved: (r: ServiceRequest) => void
}) {
  const [date, setDate] = useState("")
  const [note, setNote] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!to) return
    setDate(request.scheduled_date ?? request.requested_date ?? "")
    setNote("")
    setErrors({})
    setFormError(null)
  }, [to, request])

  if (!to) return null
  const from = request.status
  const cancelling = to === "cancelled"

  async function submit(e: FormEvent) {
    e.preventDefault()
    const local: Record<string, string> = {}
    if (to === "scheduled" && !date) local.scheduled_date = "Choose the day of the visit."
    if (cancelling && !note.trim()) local.note = "Write why the request is cancelled."
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length) return
    setSaving(true)
    try {
      const saved = await api<ServiceRequest>(`/service-requests/${request.id}/status`, {
        method: "POST",
        body: {
          status: to,
          note: note.trim() || null,
          ...(to === "scheduled" ? { scheduled_date: date } : {}),
        },
      })
      onSaved(saved)
    } catch (err) {
      const f = fieldErrors(err)
      setErrors(f)
      setFormError(errorText(err, f))
    } finally {
      setSaving(false)
    }
  }

  const sub =
    to === "scheduled"
      ? from === "scheduled"
        ? `Now planned for ${dayText(request.scheduled_date)}`
        : "Set the day the team will go"
      : `${STATUS_LABEL[from]} → ${STATUS_LABEL[to]}`

  return (
    <Drawer
      open
      onClose={onClose}
      title={`${moveLabel(from, to)} · ${request.number}`}
      sub={sub}
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Back
          </button>
          <button type="submit" form="status-form" className={"ax-btn" + (cancelling ? " warn" : "")} disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} {moveLabel(from, to)}
          </button>
        </>
      }
    >
      <form id="status-form" onSubmit={submit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}
        {to === "completed" && (
          <p className="ax-cell-sub" style={{ marginBottom: 18 }}>
            A completed request is closed for good — it cannot be reopened or changed.
          </p>
        )}
        {to === "scheduled" && (
          <Field
            label="Visit date"
            htmlFor="sf-date"
            error={errors.scheduled_date}
            help={request.requested_date ? `The customer prefers ${dayText(request.requested_date)}` : undefined}
            required
          >
            <input
              id="sf-date"
              type="date"
              className="ax-input plain"
              min={addisToday()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={!!errors.scheduled_date}
            />
          </Field>
        )}
        <Field
          label={cancelling ? "Reason" : "Note"}
          htmlFor="sf-note"
          error={errors.note}
          help={cancelling ? "Shown on the timeline" : "Optional — shown on the timeline"}
          required={cancelling}
        >
          <textarea
            id="sf-note"
            className="ax-input plain"
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-invalid={!!errors.note}
          />
        </Field>
      </form>
    </Drawer>
  )
}

export function EditDrawer({
  request,
  open,
  onClose,
  onSaved,
}: {
  request: ServiceRequest
  open: boolean
  onClose: () => void
  onSaved: (r: ServiceRequest) => void
}) {
  const fields = request.form?.fields ?? []
  const [siteId, setSiteId] = useState("")
  const [priority, setPriority] = useState(request.priority)
  const [requestedDate, setRequestedDate] = useState("")
  const [notes, setNotes] = useState("")
  const [answers, setAnswers] = useState<AnswerValues>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const sites = useApi<Site[]>(open ? `/customers/${request.customer.id}/sites` : null)

  useEffect(() => {
    if (!open) return
    setSiteId(request.site?.id ?? "")
    setPriority(request.priority)
    setRequestedDate(request.requested_date ?? "")
    setNotes(request.notes ?? "")
    setAnswers(toValues(request.form?.fields ?? [], request.answers))
    setErrors({})
    setFormError(null)
  }, [open, request])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    try {
      const saved = await api<ServiceRequest>(`/service-requests/${request.id}`, {
        method: "PUT",
        body: {
          // only when changed: after a customer merge the current site belongs to the other customer
          ...(siteId !== (request.site?.id ?? "") ? { site_id: siteId || null } : {}),
          priority,
          requested_date: requestedDate || null,
          notes: notes.trim() || null,
          ...(fields.length ? { answers: cleanAnswers(fields, answers) } : {}),
        },
      })
      onSaved(saved)
    } catch (err) {
      if (err instanceof ApiError && err.code === "FORM_INVALID") {
        const byKey = answerErrors(err.details)
        setErrors(Object.fromEntries(Object.entries(byKey).map(([k, m]) => ["a:" + k, m])))
        setFormError(byKey._form ?? "Some answers are not accepted — see the questions marked in red.")
      } else {
        const f = fieldErrors(err)
        setErrors(f)
        setFormError(errorText(err, f))
      }
    } finally {
      setSaving(false)
    }
  }

  const answerErrs = Object.fromEntries(
    Object.entries(errors)
      .filter(([k]) => k.startsWith("a:"))
      .map(([k, m]) => [k.slice(2), m]),
  )
  const siteList: { id: string; name: string; label: string }[] = (sites.data ?? [])
    .filter((s) => s.is_active || s.id === request.site?.id)
    .map((s) => ({ id: s.id, name: s.name, label: placeLine(s) }))
  // the current site may be missing from the list (moved to another customer in a merge): keep it selectable
  if (request.site && !siteList.some((s) => s.id === request.site!.id))
    siteList.unshift({ id: request.site.id, name: request.site.name, label: request.site.city ?? "" })

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Edit ${request.number}`}
      sub="Changes are recorded on the timeline and in the audit log"
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="request-edit" className="ax-btn" disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} Save changes
          </button>
        </>
      }
    >
      <form id="request-edit" onSubmit={submit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}
        <fieldset className="ax-fieldset">
          <legend>Request</legend>
          <div className="ax-form-grid">
            <Field label="Site" htmlFor="re-site" error={errors.site_id} wide>
              <select
                id="re-site"
                className="ax-input plain"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
              >
                <option value="">Not chosen</option>
                {siteList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.label ? ` — ${s.label}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Priority" htmlFor="re-priority">
              <select
                id="re-priority"
                className="ax-input plain"
                value={priority}
                onChange={(e) => setPriority(e.target.value as "normal" | "urgent")}
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Customer's preferred date" htmlFor="re-date" error={errors.requested_date}>
              <input
                id="re-date"
                type="date"
                className="ax-input plain"
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
              />
            </Field>
            <Field label="Notes" htmlFor="re-notes" error={errors.notes} help="Only staff see this" wide>
              <textarea
                id="re-notes"
                className="ax-input plain"
                rows={3}
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </div>
        </fieldset>
        {fields.length > 0 && (
          <fieldset className="ax-fieldset">
            <legend>Answers (form version {request.form_version})</legend>
            <AnswerFields
              fields={fields}
              values={answers}
              errors={answerErrs}
              idPrefix="re-a"
              onChange={(key, value) => setAnswers((a) => ({ ...a, [key]: value }))}
            />
          </fieldset>
        )}
      </form>
    </Drawer>
  )
}
