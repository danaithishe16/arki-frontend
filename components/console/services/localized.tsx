"use client"

/**
 * Inputs for text the website shows in two languages: English (required) and Amharic (optional). The backend
 * stores them as {"en": "...", "am": "..."} (LocalizedText in app/modules/services/forms.py); the website shows
 * Amharic when the visitor chose it and it exists, otherwise English.
 *
 * `errors` uses the backend's dotted paths ("name.en", "provides.2.en"); each input shows its own message.
 */

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"

import type { LocalizedText } from "@/lib/api"

export const emptyText = (): LocalizedText => ({ en: "", am: "" })

/** Removes empty Amharic so the backend stores null, and trims both. */
export function cleanText(x: LocalizedText): LocalizedText {
  return { en: x.en.trim(), am: x.am?.trim() ? x.am.trim() : null }
}

export function LocalizedInput({
  id,
  label,
  value,
  onChange,
  errors,
  path,
  required,
  multiline,
  help,
  max = 2000,
}: {
  id: string
  label: string
  value: LocalizedText
  onChange: (next: LocalizedText) => void
  errors: Record<string, string>
  path: string
  required?: boolean
  multiline?: boolean
  help?: string
  max?: number
}) {
  const enError = errors[path + ".en"] ?? errors[path]
  const amError = errors[path + ".am"]
  const box = (props: {
    id: string
    value: string
    onChange: (v: string) => void
    lang?: string
    placeholder?: string
    "aria-label"?: string
    "aria-invalid"?: boolean
    "aria-describedby"?: string
  }) => {
    const { onChange: set, ...rest } = props
    return multiline ? (
      <textarea {...rest} className="ax-input plain" rows={3} maxLength={max} onChange={(e) => set(e.target.value)} />
    ) : (
      <input {...rest} className="ax-input plain" maxLength={max} onChange={(e) => set(e.target.value)} />
    )
  }
  return (
    <div className={"ax-field wide" + (enError || amError ? " invalid" : "")}>
      <label className="ax-label" htmlFor={id + "-en"}>
        {label}
        {required && <span className="ax-req"> *</span>}
      </label>
      <div className="ax-l10n">
        <div className="ax-l10n-row">
          <span className="ax-l10n-tag" aria-hidden="true">
            EN
          </span>
          {box({
            id: id + "-en",
            value: value.en,
            "aria-invalid": !!enError,
            "aria-describedby": enError ? id + "-en-error" : undefined,
            onChange: (v) => onChange({ ...value, en: v }),
          })}
        </div>
        <div className="ax-l10n-row">
          <span className="ax-l10n-tag am" aria-hidden="true">
            አማ
          </span>
          {box({
            id: id + "-am",
            value: value.am ?? "",
            lang: "am",
            placeholder: "Amharic (optional)",
            "aria-label": label + " in Amharic",
            onChange: (v) => onChange({ ...value, am: v }),
          })}
        </div>
      </div>
      {enError ? (
        <span className="ax-field-error" id={id + "-en-error"} role="alert">
          {enError}
        </span>
      ) : amError ? (
        <span className="ax-field-error" role="alert">
          {amError}
        </span>
      ) : (
        help && <span className="ax-field-help">{help}</span>
      )}
    </div>
  )
}

/** A list of two-language lines ("What we provide", "Benefits") with add, move and remove. */
export function LocalizedList({
  id,
  label,
  help,
  items,
  onChange,
  errors,
  path,
  limit = 20,
  itemLabel,
}: {
  id: string
  label: string
  help?: string
  items: LocalizedText[]
  onChange: (next: LocalizedText[]) => void
  errors: Record<string, string>
  path: string
  limit?: number
  itemLabel: string
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    onChange(next)
  }
  return (
    <div className={"ax-field wide" + (errors[path] ? " invalid" : "")}>
      <span className="ax-label">{label}</span>
      {help && <span className="ax-field-help">{help}</span>}
      <div className="ax-l10n-list">
        {items.map((item, i) => {
          const err = errors[`${path}.${i}.en`] ?? errors[`${path}.${i}`]
          return (
            <div key={i} className={"ax-l10n-item" + (err ? " invalid" : "")}>
              <div className="ax-l10n">
                <div className="ax-l10n-row">
                  <span className="ax-l10n-tag" aria-hidden="true">
                    EN
                  </span>
                  <input
                    id={`${id}-${i}-en`}
                    className="ax-input plain"
                    aria-label={`${itemLabel} ${i + 1}`}
                    value={item.en}
                    maxLength={2000}
                    onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))}
                  />
                </div>
                <div className="ax-l10n-row">
                  <span className="ax-l10n-tag am" aria-hidden="true">
                    አማ
                  </span>
                  <input
                    className="ax-input plain"
                    lang="am"
                    placeholder="Amharic (optional)"
                    aria-label={`${itemLabel} ${i + 1} in Amharic`}
                    value={item.am ?? ""}
                    maxLength={2000}
                    onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, am: e.target.value } : x)))}
                  />
                </div>
              </div>
              <span className="ax-item-tools">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up">
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === items.length - 1}
                  aria-label="Move down"
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  aria-label={`Remove ${itemLabel} ${i + 1}`}
                >
                  <Trash2 />
                </button>
              </span>
              {err && <span className="ax-field-error">{err}</span>}
            </div>
          )
        })}
        {items.length < limit && (
          <button type="button" className="ax-add-row" onClick={() => onChange([...items, emptyText()])}>
            <Plus /> Add {itemLabel}
          </button>
        )}
      </div>
      {errors[path] && <span className="ax-field-error">{errors[path]}</span>}
    </div>
  )
}
