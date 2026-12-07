"use client"

/**
 * The questions of a service's booking form as real inputs (staff filling a request in for a customer, or
 * correcting answers). The form comes from the service (GET /services/{id}/form-schema) or, when editing, from
 * the request itself (the version it was made with). Values are kept as typed; lib/requests.ts cleanAnswers()
 * turns them into what the backend expects.
 */

import type { FormField } from "@/lib/api"
import { t } from "@/lib/services"

export type AnswerValues = Record<string, unknown>

/** Saved answers → input values (numbers become text so the input can hold them). */
export function toValues(fields: FormField[], answers: Record<string, unknown>): AnswerValues {
  const out: AnswerValues = {}
  for (const f of fields) {
    const v = answers[f.key]
    if (f.type === "checkbox") out[f.key] = !!v
    else if (f.type === "multiselect") out[f.key] = Array.isArray(v) ? v : []
    else out[f.key] = v === null || v === undefined ? "" : String(v)
  }
  return out
}

export function AnswerFields({
  fields,
  values,
  errors,
  onChange,
  idPrefix = "ans",
}: {
  fields: FormField[]
  values: AnswerValues
  errors: Record<string, string>
  onChange: (key: string, value: unknown) => void
  idPrefix?: string
}) {
  return (
    <div className="ax-answers">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.key}`
        const error = errors[f.key]
        const help = t(f.help)
        const v = values[f.key]
        const common = {
          id,
          "aria-invalid": !!error,
          "aria-describedby": error ? `${id}-error` : undefined,
        }
        return (
          <div key={f.key} className={"ax-field" + (error ? " invalid" : "")}>
            {f.type !== "checkbox" && (
              <label className="ax-label" htmlFor={id}>
                {t(f.label)}
                {f.required && <span className="ax-req"> *</span>}
              </label>
            )}
            {f.type === "textarea" ? (
              <textarea
                {...common}
                className="ax-input plain"
                rows={3}
                maxLength={f.max ?? undefined}
                value={String(v ?? "")}
                onChange={(e) => onChange(f.key, e.target.value)}
              />
            ) : f.type === "select" ? (
              <select
                {...common}
                className="ax-input plain"
                value={String(v ?? "")}
                onChange={(e) => onChange(f.key, e.target.value)}
              >
                <option value="">Choose…</option>
                {(f.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.label)}
                  </option>
                ))}
              </select>
            ) : f.type === "multiselect" ? (
              <div className="ax-answer-choices" id={id} role="group" aria-invalid={!!error}>
                {(f.options ?? []).map((o) => {
                  const list = Array.isArray(v) ? (v as string[]) : []
                  const on = list.includes(o.value)
                  return (
                    <label key={o.value} className={"ax-answer-choice" + (on ? " on" : "")}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => onChange(f.key, on ? list.filter((x) => x !== o.value) : [...list, o.value])}
                      />
                      {t(o.label)}
                    </label>
                  )
                })}
              </div>
            ) : f.type === "checkbox" ? (
              <label className="ax-check" htmlFor={id}>
                <input {...common} type="checkbox" checked={!!v} onChange={(e) => onChange(f.key, e.target.checked)} />
                <span>
                  {t(f.label)}
                  {f.required && <span className="ax-req"> *</span>}
                </span>
              </label>
            ) : (
              <input
                {...common}
                className="ax-input plain"
                type={f.type === "phone" ? "tel" : f.type}
                inputMode={f.type === "number" ? "decimal" : f.type === "phone" ? "tel" : undefined}
                min={f.type === "number" ? (f.min ?? undefined) : undefined}
                max={f.type === "number" ? (f.max ?? undefined) : undefined}
                maxLength={f.type === "text" ? (f.max ?? undefined) : undefined}
                placeholder={f.type === "phone" ? "0911 22 33 44" : undefined}
                value={String(v ?? "")}
                onChange={(e) => onChange(f.key, e.target.value)}
              />
            )}
            {error ? (
              <span className="ax-field-error" id={`${id}-error`} role="alert">
                {error}
              </span>
            ) : (
              help && <span className="ax-field-help">{help}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
