"use client"

/**
 * "New request" drawer: staff record a request for a customer (a phone call, a walk-in, an email).
 *
 * 1. Customer — search GET /customers?q= (or arrive with ?customer=<id> from a customer page).
 * 2. Site — the customer's sites, GET /customers/{id}/sites (optional).
 * 3. Service — active services, GET /services?is_active=true; its booking form, GET /services/{id}/form-schema.
 * 4. Answers, priority, preferred date, notes, and "Assign to" (only with ...service-request.assign).
 * Saves with POST /service-requests. Answer errors (422 FORM_INVALID) are shown on each question.
 */

import { useEffect, useMemo, useState, type FormEvent } from "react"
import { AlertCircle, Loader2, Search, X } from "lucide-react"

import { AnswerFields, type AnswerValues } from "@/components/console/requests/answer-fields"
import { Drawer, Field } from "@/components/console/ui"
import {
  api,
  ApiError,
  fieldErrors,
  type Customer,
  type FormSchema,
  type Page,
  type PersonRef,
  type Service,
  type ServiceRequest,
  type Site,
} from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { placeLine } from "@/lib/customers"
import { formatPhone } from "@/lib/format"
import { answerErrors, cleanAnswers, REQUEST_PERMS } from "@/lib/requests"
import { addisToday, t } from "@/lib/services"
import { useApi } from "@/lib/use-api"

type CustomerPick = Pick<Customer, "id" | "code" | "name" | "phone">

export function RequestForm({
  open,
  customerId,
  onClose,
  onSaved,
}: {
  open: boolean
  /** Start with this customer chosen (from ?customer=<id>). */
  customerId?: string | null
  onClose: () => void
  onSaved: (r: ServiceRequest) => void
}) {
  const { can } = useAuth()
  const canAssign = can(REQUEST_PERMS.assign)
  // The drawer looks up customers and services, so the role needs those two "view" permissions as well.
  const missing = [
    !can("arki.customers.customer.read") && "Customers – view",
    !can("arki.services.service.read") && "Services – view",
  ].filter(Boolean)

  const [customer, setCustomer] = useState<CustomerPick | null>(null)
  const [search, setSearch] = useState("")
  const [found, setFound] = useState<CustomerPick[] | null>(null)
  const [siteId, setSiteId] = useState("")
  const [serviceId, setServiceId] = useState("")
  const [answers, setAnswers] = useState<AnswerValues>({})
  const [priority, setPriority] = useState<"normal" | "urgent">("normal")
  const [channel, setChannel] = useState<"staff" | "phone">("phone")
  const [requestedDate, setRequestedDate] = useState("")
  const [notes, setNotes] = useState("")
  const [assignee, setAssignee] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Fresh form each time the drawer opens.
  useEffect(() => {
    if (!open) return
    setCustomer(null)
    setSearch("")
    setFound(null)
    setSiteId("")
    setServiceId("")
    setAnswers({})
    setPriority("normal")
    setChannel("phone")
    setRequestedDate("")
    setNotes("")
    setAssignee("")
    setErrors({})
    setFormError(null)
  }, [open])

  // Arriving from a customer page: load that customer.
  useEffect(() => {
    if (!open || !customerId) return
    let cancelled = false
    api<Customer>(`/customers/${customerId}`)
      .then((c) => !cancelled && setCustomer(c))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [open, customerId])

  // Customer search, 300 ms after typing stops.
  useEffect(() => {
    if (!open || customer) return
    const q = search.trim()
    if (q.length < 2) {
      setFound(null)
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      api<Page<Customer>>("/customers", { query: { q, page_size: 6 } })
        .then((p) => !cancelled && setFound(p.items))
        .catch(() => !cancelled && setFound([]))
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [open, customer, search])

  const sites = useApi<Site[]>(open && customer ? `/customers/${customer.id}/sites` : null)
  const services = useApi<Page<Service>>(open ? "/services" : null, { is_active: true, page_size: 100 })
  const service = services.data?.items.find((s) => s.id === serviceId) ?? null
  const form = useApi<FormSchema>(service?.form_version ? `/services/${service.id}/form-schema` : null)
  const fields = useMemo(() => (service?.form_version ? (form.data?.schema.fields ?? []) : []), [service, form.data])
  const staff = useApi<PersonRef[]>(open && canAssign ? "/service-requests/assignees" : null)
  const activeSites = (sites.data ?? []).filter((s) => s.is_active)

  function pickService(id: string) {
    setServiceId(id)
    setAnswers({})
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith("a:"))))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const local: Record<string, string> = {}
    if (!customer) local.customer_id = "Choose the customer."
    if (!serviceId) local.service_id = "Choose the service."
    for (const f of fields) {
      const v = answers[f.key]
      const empty = v === undefined || v === "" || v === false || (Array.isArray(v) && !v.length)
      if (f.required && empty) local["a:" + f.key] = "This answer is needed."
    }
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length) {
      setFormError("Please fill in the fields marked in red.")
      return
    }
    setSaving(true)
    try {
      const saved = await api<ServiceRequest>("/service-requests", {
        method: "POST",
        body: {
          customer_id: customer!.id,
          site_id: siteId || null,
          service_id: serviceId,
          answers: cleanAnswers(fields, answers),
          priority,
          channel,
          requested_date: requestedDate || null,
          notes: notes.trim() || null,
          ...(canAssign && assignee ? { assigned_to: assignee } : {}),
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
        setFormError(
          Object.keys(f).length
            ? "Please correct the fields marked in red."
            : err instanceof ApiError
              ? err.message
              : "Something went wrong.",
        )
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

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New service request"
      sub="The request number is given automatically"
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="request-form" className="ax-btn" disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} Create request
          </button>
        </>
      }
    >
      <form id="request-form" onSubmit={submit} noValidate>
        {missing.length > 0 && (
          <div className="ax-notice warn" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>
              To create requests your role also needs <b>{missing.join(" and ")}</b>. Ask an administrator to add{" "}
              {missing.length > 1 ? "them" : "it"} under Roles &amp; permissions.
            </span>
          </div>
        )}
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}

        <fieldset className="ax-fieldset">
          <legend>Customer</legend>
          {customer ? (
            <div className="ax-picked">
              <div>
                <strong>{customer.name}</strong>
                <span className="ax-mono">
                  {customer.code} · {formatPhone(customer.phone)}
                </span>
              </div>
              <button
                type="button"
                className="ax-icon-btn"
                aria-label="Choose another customer"
                onClick={() => {
                  setCustomer(null)
                  setSiteId("")
                }}
              >
                <X />
              </button>
            </div>
          ) : (
            <Field label="Find the customer" htmlFor="rf-customer" error={errors.customer_id} required>
              <div className="ax-search wide">
                <Search aria-hidden="true" />
                <input
                  id="rf-customer"
                  type="search"
                  placeholder="Name, code or phone"
                  value={search}
                  autoComplete="off"
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              {found && (
                <ul className="ax-pick-list">
                  {found.length === 0 && (
                    <li className="ax-cell-sub">No customer matches. Add them under Customers first.</li>
                  )}
                  {found.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomer(c)
                          setErrors(({ customer_id: _, ...rest }) => rest)
                        }}
                      >
                        <strong>{c.name}</strong>
                        <span className="ax-mono">
                          {c.code} · {formatPhone(c.phone)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Field>
          )}
          {customer && (
            <Field
              label="Site"
              htmlFor="rf-site"
              error={errors.site_id}
              help={activeSites.length ? "Where the work is done" : "This customer has no sites yet"}
            >
              <select
                id="rf-site"
                className="ax-input plain"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                disabled={!activeSites.length}
              >
                <option value="">Not chosen</option>
                {activeSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {placeLine(s) ? ` — ${placeLine(s)}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </fieldset>

        <fieldset className="ax-fieldset">
          <legend>Service</legend>
          <Field label="Service" htmlFor="rf-service" error={errors.service_id} required>
            <select
              id="rf-service"
              className="ax-input plain"
              value={serviceId}
              onChange={(e) => pickService(e.target.value)}
              aria-invalid={!!errors.service_id}
            >
              <option value="">{services.loading ? "Loading…" : "Choose…"}</option>
              {(services.data?.items ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.short_name)}
                </option>
              ))}
            </select>
          </Field>
          {service && service.form_version && !form.data && form.loading && (
            <p className="ax-cell-sub">Loading the booking form…</p>
          )}
          {service && !service.form_version && (
            <p className="ax-cell-sub" style={{ marginBottom: 18 }}>
              This service has no booking form — write what the customer needs in the notes.
            </p>
          )}
          {fields.length > 0 && (
            <AnswerFields
              fields={fields}
              values={answers}
              errors={answerErrs}
              idPrefix="rf-a"
              onChange={(key, value) => {
                setAnswers((a) => ({ ...a, [key]: value }))
                setErrors(({ ["a:" + key]: _, ...rest }) => rest)
              }}
            />
          )}
        </fieldset>

        <fieldset className="ax-fieldset">
          <legend>Handling</legend>
          <div className="ax-form-grid">
            <Field label="How did it come in?" htmlFor="rf-channel">
              <select
                id="rf-channel"
                className="ax-input plain"
                value={channel}
                onChange={(e) => setChannel(e.target.value as "staff" | "phone")}
              >
                <option value="phone">Phone call</option>
                <option value="staff">In person / other</option>
              </select>
            </Field>
            <Field label="Priority" htmlFor="rf-priority">
              <select
                id="rf-priority"
                className="ax-input plain"
                value={priority}
                onChange={(e) => setPriority(e.target.value as "normal" | "urgent")}
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field
              label="Customer's preferred date"
              htmlFor="rf-date"
              error={errors.requested_date}
              help="Optional — schedule it later"
            >
              <input
                id="rf-date"
                type="date"
                className="ax-input plain"
                min={addisToday()}
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
              />
            </Field>
            {canAssign && (
              <Field label="Assign to" htmlFor="rf-assign" error={errors.assigned_to}>
                <select
                  id="rf-assign"
                  className="ax-input plain"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">Nobody yet</option>
                  {(staff.data ?? []).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Notes" htmlFor="rf-notes" error={errors.notes} help="Only staff see this" wide>
              <textarea
                id="rf-notes"
                className="ax-input plain"
                rows={3}
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </div>
        </fieldset>
      </form>
    </Drawer>
  )
}
