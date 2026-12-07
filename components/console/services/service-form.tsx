"use client"

/**
 * Drawer to create a service (POST /services, arki.services.service.create) or edit one
 * (PUT /services/{id}, arki.services.service.update).
 *
 * The code is chosen once (suggested from the short name) and never changes: the website links to it.
 * Errors: 409 SERVICE_CODE_EXISTS under the code; 422 messages under each field ("name.en", "provides.0.en").
 */

import { useEffect, useState, type FormEvent } from "react"
import { Loader2 } from "lucide-react"

import { cleanText, emptyText, LocalizedInput, LocalizedList } from "@/components/console/services/localized"
import { Drawer, Field } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type LocalizedText, type Service, type ServiceCategory } from "@/lib/api"
import { CATEGORY_LABEL, CODE_PATTERN, intervalLabel, toCode } from "@/lib/services"

type Values = {
  code: string
  category: ServiceCategory
  name: LocalizedText
  short_name: LocalizedText
  summary: LocalizedText
  provides: LocalizedText[]
  benefits: LocalizedText[]
  is_recurring: boolean
  default_interval_days: string
  display_order: string
}

const EMPTY: Values = {
  code: "",
  category: "cleaning",
  name: emptyText(),
  short_name: emptyText(),
  summary: emptyText(),
  provides: [],
  benefits: [],
  is_recurring: false,
  default_interval_days: "",
  display_order: "0",
}

function fromService(s: Service): Values {
  const copy = (x: LocalizedText | null): LocalizedText => ({ en: x?.en ?? "", am: x?.am ?? "" })
  return {
    code: s.code,
    category: s.category,
    name: copy(s.name),
    short_name: copy(s.short_name),
    summary: copy(s.summary),
    provides: s.provides.map(copy),
    benefits: s.benefits.map(copy),
    is_recurring: s.is_recurring,
    default_interval_days: s.default_interval_days ? String(s.default_interval_days) : "",
    display_order: String(s.display_order),
  }
}

/** Quick picks for "how often"; any number of days can be typed. */
const INTERVALS = [30, 90, 180, 365]

export function ServiceForm({
  open,
  service,
  onClose,
  onSaved,
}: {
  open: boolean
  service: Service | null
  onClose: () => void
  onSaved: (s: Service) => void
}) {
  const editing = !!service
  const [values, setValues] = useState<Values>(EMPTY)
  const [codeTouched, setCodeTouched] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setValues(service ? fromService(service) : EMPTY)
    setCodeTouched(!!service)
    setErrors({})
    setFormError(null)
  }, [open, service])

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }))

  function setShortName(next: LocalizedText) {
    setValues((v) => ({ ...v, short_name: next, code: codeTouched ? v.code : toCode(next.en) }))
  }

  function check(): Record<string, string> {
    const out: Record<string, string> = {}
    if (!editing && !CODE_PATTERN.test(values.code))
      out.code = "Small letters, numbers and single dashes, like tank-cleaning."
    if (!values.name.en.trim()) out["name.en"] = "Enter the full name in English."
    if (!values.short_name.en.trim()) out["short_name.en"] = "Enter a short name in English."
    values.provides.forEach((x, i) => !x.en.trim() && (out[`provides.${i}.en`] = "Write the line or remove it."))
    values.benefits.forEach((x, i) => !x.en.trim() && (out[`benefits.${i}.en`] = "Write the line or remove it."))
    const days = Number(values.default_interval_days)
    if (values.is_recurring && !(Number.isInteger(days) && days >= 1 && days <= 3650))
      out.default_interval_days = "Enter a number of days between 1 and 3650."
    const order = Number(values.display_order)
    if (!(Number.isInteger(order) && order >= 0 && order <= 1000)) out.display_order = "A whole number from 0 to 1000."
    return out
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const problems = check()
    setErrors(problems)
    setFormError(Object.keys(problems).length ? "Please correct the fields marked in red." : null)
    if (Object.keys(problems).length) return

    const body: Record<string, unknown> = {
      category: values.category,
      name: cleanText(values.name),
      short_name: cleanText(values.short_name),
      summary: values.summary.en.trim() ? cleanText(values.summary) : null,
      provides: values.provides.map(cleanText),
      benefits: values.benefits.map(cleanText),
      is_recurring: values.is_recurring,
      default_interval_days: values.is_recurring ? Number(values.default_interval_days) : null,
      display_order: Number(values.display_order),
    }
    if (!editing) body.code = values.code

    setSaving(true)
    try {
      const saved = editing
        ? await api<Service>(`/services/${service.id}`, { method: "PUT", body })
        : await api<Service>("/services", { method: "POST", body })
      onSaved(saved)
    } catch (err) {
      if (err instanceof ApiError && err.code === "SERVICE_CODE_EXISTS") {
        setErrors({ code: "Another service already uses this code. Choose another." })
        setFormError(null)
      } else {
        const byField = fieldErrors(err)
        setErrors(byField)
        setFormError(
          byField._form ??
            (Object.keys(byField).length
              ? "Please correct the fields marked in red."
              : err instanceof ApiError
                ? err.message
                : "Something went wrong."),
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editing ? "Edit service" : "New service"}
      sub={editing ? service.name.en : "Shown on the website once it is active"}
      footer={
        <>
          <button type="button" className="ax-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="service-form" className="ax-btn" disabled={saving}>
            {saving && <Loader2 className="ax-spin" />} {editing ? "Save changes" : "Create service"}
          </button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate>
        {formError && (
          <div className="ax-notice error" role="alert" style={{ marginBottom: 16 }}>
            <span>{formError}</span>
          </div>
        )}
        <div className="ax-form-grid">
          <LocalizedInput
            id="svc-short"
            label="Short name"
            help="Used in menus and buttons, e.g. Cleaning & Disinfection"
            value={values.short_name}
            onChange={setShortName}
            errors={errors}
            path="short_name"
            required
            max={120}
          />
          <LocalizedInput
            id="svc-name"
            label="Full name"
            help="The title of the service on the website"
            value={values.name}
            onChange={(v) => set("name", v)}
            errors={errors}
            path="name"
            required
          />

          <Field
            label="Code"
            htmlFor="svc-code"
            error={errors.code}
            help={
              editing
                ? "Cannot change: the website links to it."
                : "Permanent id in website links. Suggested from the short name."
            }
            required={!editing}
          >
            <input
              id="svc-code"
              className="ax-input plain mono"
              value={values.code}
              disabled={editing}
              maxLength={50}
              aria-invalid={!!errors.code}
              onChange={(e) => {
                setCodeTouched(true)
                set("code", e.target.value.toLowerCase())
              }}
            />
          </Field>
          <Field label="Category" htmlFor="svc-category">
            <select
              id="svc-category"
              className="ax-input plain"
              value={values.category}
              onChange={(e) => set("category", e.target.value as ServiceCategory)}
            >
              {(Object.keys(CATEGORY_LABEL) as ServiceCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </Field>

          <LocalizedInput
            id="svc-summary"
            label="Summary"
            help="One or two sentences under the title on the website"
            value={values.summary}
            onChange={(v) => set("summary", v)}
            errors={errors}
            path="summary"
            multiline
          />
          <LocalizedList
            id="svc-provides"
            label="What we provide"
            help="The list on the service's page, one line each"
            items={values.provides}
            onChange={(v) => set("provides", v)}
            errors={errors}
            path="provides"
            itemLabel="line"
          />
          <LocalizedList
            id="svc-benefits"
            label="Benefits"
            help="Why customers choose it, one line each"
            items={values.benefits}
            onChange={(v) => set("benefits", v)}
            errors={errors}
            path="benefits"
            itemLabel="benefit"
          />

          <label className="ax-check wide">
            <input
              type="checkbox"
              checked={values.is_recurring}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  is_recurring: e.target.checked,
                  default_interval_days: e.target.checked && !v.default_interval_days ? "180" : v.default_interval_days,
                }))
              }
            />
            Repeats on a schedule (for reminders, e.g. tank cleaning every 6 months)
          </label>
          {values.is_recurring && (
            <Field
              label="Repeat every (days)"
              htmlFor="svc-interval"
              error={errors.default_interval_days}
              help={intervalLabel(Number(values.default_interval_days)) || "Number of days between visits"}
              wide
            >
              <div className="ax-inline">
                <input
                  id="svc-interval"
                  className="ax-input plain"
                  type="number"
                  min={1}
                  max={3650}
                  style={{ maxWidth: 120 }}
                  value={values.default_interval_days}
                  aria-invalid={!!errors.default_interval_days}
                  onChange={(e) => set("default_interval_days", e.target.value)}
                />
                {INTERVALS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={"ax-chip-btn" + (values.default_interval_days === String(d) ? " on" : "")}
                    onClick={() => set("default_interval_days", String(d))}
                  >
                    {intervalLabel(d).replace("Every ", "")}
                  </button>
                ))}
              </div>
            </Field>
          )}

          <Field
            label="Order on the website"
            htmlFor="svc-order"
            error={errors.display_order}
            help="Smaller numbers come first"
          >
            <input
              id="svc-order"
              className="ax-input plain"
              type="number"
              min={0}
              max={1000}
              value={values.display_order}
              aria-invalid={!!errors.display_order}
              onChange={(e) => set("display_order", e.target.value)}
            />
          </Field>
        </div>
      </form>
    </Drawer>
  )
}
