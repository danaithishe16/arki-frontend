"use client"

/**
 * Create or edit a customer in a side drawer.
 *
 * - Create: POST /customers. While staff type the phone, email, TIN or name, POST /customers/check-duplicates
 *   shows existing customers that look the same, so a second record is not made by mistake. If the backend still
 *   answers 409 CUSTOMER_DUPLICATE, the matches are shown with a "Create anyway" button (allow_duplicate: true).
 * - Edit: PUT /customers/{id} with only the changed fields.
 * - 422 VALIDATION_ERROR: each message is shown under its field (details.errors[].field).
 */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { AlertCircle, Loader2, TriangleAlert } from "lucide-react"

import { Drawer, Field } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type Customer, type DuplicateMatch } from "@/lib/api"
import { CUSTOMER_TYPE_LABEL, cleanBody } from "@/lib/customers"
import { formatPhone } from "@/lib/format"

type Values = {
  type: Customer["type"]
  name: string
  phone: string
  email: string
  tin: string
  region: string
  city: string
  subcity: string
  woreda: string
  kebele: string
  address_line: string
  preferred_channel: Customer["preferred_channel"]
  language: Customer["language"]
  status: Customer["status"]
  notes: string
}

const EMPTY: Values = {
  type: "individual",
  name: "",
  phone: "",
  email: "",
  tin: "",
  region: "Addis Ababa",
  city: "Addis Ababa",
  subcity: "",
  woreda: "",
  kebele: "",
  address_line: "",
  preferred_channel: "sms",
  language: "en",
  status: "active",
  notes: "",
}

function fromCustomer(c: Customer): Values {
  return {
    type: c.type,
    name: c.name,
    phone: c.phone,
    email: c.email ?? "",
    tin: c.tin ?? "",
    region: c.region ?? "",
    city: c.city ?? "",
    subcity: c.subcity ?? "",
    woreda: c.woreda ?? "",
    kebele: c.kebele ?? "",
    address_line: c.address_line ?? "",
    preferred_channel: c.preferred_channel,
    language: c.language,
    status: c.status,
    notes: c.notes ?? "",
  }
}

const REASON_LABEL = { phone: "same phone", email: "same email", tin: "same TIN", name: "similar name" }

/** Checks done in the browser before sending; the backend checks again. */
function localErrors(v: Values): Record<string, string> {
  const e: Record<string, string> = {}
  if (!v.name.trim()) e.name = "Enter the customer's name."
  if (!v.phone.trim()) e.phone = "Enter a phone number."
  if (v.tin.trim() && !/^\d{10}$/.test(v.tin.trim())) e.tin = "A TIN has 10 digits."
  if (v.preferred_channel === "email" && !v.email.trim()) e.email = "Needed when the preferred channel is email."
  return e
}

export function CustomerForm({
  open,
  customer,
  onClose,
  onSaved,
}: {
  open: boolean
  /** null = create a new customer */
  customer: Customer | null
  onClose: () => void
  onSaved: (customer: Customer) => void
}) {
  const editing = !!customer
  const initial = useMemo(() => (customer ? fromCustomer(customer) : EMPTY), [customer])
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [matches, setMatches] = useState<DuplicateMatch[]>([])
  const [conflict, setConflict] = useState(false)
  const [saving, setSaving] = useState(false)

  // Fresh form each time the drawer opens.
  useEffect(() => {
    if (open) {
      setValues(initial)
      setErrors({})
      setFormError(null)
      setMatches([])
      setConflict(false)
    }
  }, [open, initial])

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => {
      if (!e[key]) return e
      const next = { ...e }
      delete next[key]
      return next
    })
    if (conflict) setConflict(false)
  }

  // Live duplicate check (create only), 500 ms after typing stops. Fields that are not valid yet are left out.
  const { name, phone, email, tin } = values
  useEffect(() => {
    if (!open || editing) return
    const body: Record<string, string> = {}
    if (name.trim().length >= 3) body.name = name.trim()
    if (phone.replace(/\D/g, "").length >= 9) body.phone = phone.trim()
    if (/^\S+@\S+\.\S+$/.test(email.trim())) body.email = email.trim()
    if (/^\d{10}$/.test(tin.trim())) body.tin = tin.trim()
    if (!Object.keys(body).length) {
      setMatches([])
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      api<DuplicateMatch[]>("/customers/check-duplicates", { method: "POST", body })
        .then((found) => !cancelled && setMatches(found))
        .catch(() => !cancelled && setMatches([])) // a half-typed phone can be invalid: just show nothing
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [open, editing, name, phone, email, tin])

  const save = useCallback(
    async (allowDuplicate: boolean) => {
      const local = localErrors(values)
      setErrors(local)
      setFormError(null)
      if (Object.keys(local).length) return
      setSaving(true)
      try {
        let saved: Customer
        if (customer) {
          // Only what changed: the backend treats a missing field as "keep".
          const before = fromCustomer(customer)
          const changed = Object.fromEntries(
            Object.entries(values).filter(([k, v]) => v !== before[k as keyof Values]),
          ) as Partial<Values>
          if (!Object.keys(changed).length) {
            onClose()
            return
          }
          saved = await api<Customer>(`/customers/${customer.id}`, { method: "PUT", body: cleanBody(changed) })
        } else {
          saved = await api<Customer>("/customers", {
            method: "POST",
            body: { ...cleanBody(values), allow_duplicate: allowDuplicate },
          })
        }
        onSaved(saved)
      } catch (err) {
        if (err instanceof ApiError && err.code === "CUSTOMER_DUPLICATE") {
          setMatches((err.details.matches as DuplicateMatch[] | undefined) ?? [])
          setConflict(true)
          setFormError(err.message)
        } else {
          const fields = fieldErrors(err)
          setErrors(fields)
          setFormError(
            Object.keys(fields).length
              ? "Please correct the fields marked in red."
              : err instanceof ApiError
                ? err.message
                : "Something went wrong.",
          )
        }
      } finally {
        setSaving(false)
      }
    },
    [values, customer, onSaved, onClose],
  )

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void save(false)
  }

  const input = (key: keyof Values, extra: Record<string, unknown> = {}) => ({
    id: "cf-" + key,
    className: "ax-input plain",
    value: values[key] as string,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value as never),
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `cf-${key}-error` : undefined,
    ...extra,
  })

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editing ? "Edit customer" : "New customer"}
      sub={editing ? `${customer.code} · changes are recorded in the audit log` : "The code is given automatically"}
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          {conflict ? (
            <button type="button" className="ax-btn warn" onClick={() => save(true)} disabled={saving}>
              {saving && <Loader2 className="ax-spin" />} Create anyway
            </button>
          ) : (
            <button type="submit" form="customer-form" className="ax-btn" disabled={saving}>
              {saving && <Loader2 className="ax-spin" />} {editing ? "Save changes" : "Create customer"}
            </button>
          )}
        </>
      }
    >
      <form id="customer-form" onSubmit={onSubmit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
            <AlertCircle />
            <span>{formError}</span>
          </div>
        )}

        {matches.length > 0 && (
          <div className={"ax-dupes" + (conflict ? " strong" : "")} role="status">
            <div className="ax-dupes-head">
              <TriangleAlert />
              {conflict ? "This customer already exists" : "Possible duplicate — check before creating"}
            </div>
            <ul>
              {matches.slice(0, 4).map((m) => (
                <li key={m.customer.id}>
                  <Link href={`/customers/view?id=${m.customer.id}`} onClick={onClose}>
                    {m.customer.name}
                  </Link>
                  <span className="ax-dupes-meta">
                    {m.customer.code} · {formatPhone(m.customer.phone)} ·{" "}
                    {m.reasons.map((r) => REASON_LABEL[r]).join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset className="ax-fieldset">
          <legend>Customer</legend>
          <div className="ax-segment" role="radiogroup" aria-label="Customer type">
            {(Object.keys(CUSTOMER_TYPE_LABEL) as Customer["type"][]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={values.type === t}
                className={values.type === t ? "on" : ""}
                onClick={() => set("type", t)}
              >
                {CUSTOMER_TYPE_LABEL[t]}
              </button>
            ))}
          </div>
          <div className="ax-form-grid">
            <Field
              label={values.type === "individual" ? "Full name" : "Organisation name"}
              htmlFor="cf-name"
              error={errors.name}
              required
              wide
            >
              <input {...input("name", { autoComplete: "off", maxLength: 200 })} />
            </Field>
            <Field label="Phone" htmlFor="cf-phone" error={errors.phone} help="0911 22 33 44 or +251 …" required>
              <input {...input("phone", { type: "tel", inputMode: "tel", maxLength: 25 })} />
            </Field>
            <Field label="Email" htmlFor="cf-email" error={errors.email}>
              <input {...input("email", { type: "email", inputMode: "email", maxLength: 254 })} />
            </Field>
            <Field label="TIN" htmlFor="cf-tin" error={errors.tin} help="10 digits, for invoices">
              <input {...input("tin", { inputMode: "numeric", maxLength: 10 })} />
            </Field>
            <Field label="Status" htmlFor="cf-status" error={errors.status}>
              <select {...input("status")}>
                <option value="active">Active</option>
                <option value="lead">Lead (not a customer yet)</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
          </div>
        </fieldset>

        <fieldset className="ax-fieldset">
          <legend>Address</legend>
          <div className="ax-form-grid">
            <Field label="Region" htmlFor="cf-region" error={errors.region}>
              <input {...input("region", { maxLength: 100 })} />
            </Field>
            <Field label="City" htmlFor="cf-city" error={errors.city}>
              <input {...input("city", { maxLength: 100 })} />
            </Field>
            <Field label="Sub-city" htmlFor="cf-subcity" error={errors.subcity}>
              <input {...input("subcity", { maxLength: 100 })} />
            </Field>
            <Field label="Woreda" htmlFor="cf-woreda" error={errors.woreda}>
              <input {...input("woreda", { maxLength: 100 })} />
            </Field>
            <Field label="Kebele" htmlFor="cf-kebele" error={errors.kebele}>
              <input {...input("kebele", { maxLength: 100 })} />
            </Field>
            <Field label="Street, building, house no." htmlFor="cf-address_line" error={errors.address_line} wide>
              <input {...input("address_line", { maxLength: 300 })} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="ax-fieldset">
          <legend>Communication</legend>
          <div className="ax-form-grid">
            <Field label="Preferred channel" htmlFor="cf-preferred_channel" error={errors.preferred_channel}>
              <select {...input("preferred_channel")}>
                <option value="sms">SMS</option>
                <option value="phone">Phone call</option>
                <option value="email">Email</option>
              </select>
            </Field>
            <Field label="Language" htmlFor="cf-language" error={errors.language}>
              <select {...input("language")}>
                <option value="en">English</option>
                <option value="am">Amharic</option>
              </select>
            </Field>
            <Field label="Notes" htmlFor="cf-notes" error={errors.notes} help="Only staff see this" wide>
              <textarea {...input("notes", { rows: 3, maxLength: 5000 })} />
            </Field>
          </div>
        </fieldset>
      </form>
    </Drawer>
  )
}
