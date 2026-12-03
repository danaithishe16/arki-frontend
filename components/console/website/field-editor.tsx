"use client"

/**
 * Draws a form from a section's field list (SECTIONS in lib/site-content.ts): text, long text, email, phone,
 * link, photo, icon, a list of texts, or a list of cards with their own fields. Values stay plain JSON, the
 * same shape the backend validates (app/modules/cms/content.py), so the draft can be sent as it is.
 *
 * `errors` uses dotted paths from the backend ("items.0.title"); each field shows its own message.
 */

import { useState } from "react"
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react"

import { ImagePicker } from "@/components/console/website/media-library"
import { ICONS, mediaUrl, type FieldDef, type IconName } from "@/lib/site-content"

type Values = Record<string, unknown>

/** A new, empty item for a list of cards: every field blank (icons start on the first icon). */
export function emptyItem(fields: FieldDef[]): Values {
  return Object.fromEntries(
    fields.map((f) => [
      f.key,
      f.type === "icon" ? "check-circle" : f.type === "url" ? null : f.type === "strings" ? [] : "",
    ]),
  )
}

function Counter({ value, max }: { value: string; max: number }) {
  const over = value.length > max
  const near = value.length > max * 0.85
  return (
    <span className={"ax-counter" + (over ? " over" : near ? " near" : "")} aria-live="polite">
      {value.length}/{max}
    </span>
  )
}

function Label({ def, path, error, value }: { def: FieldDef; path: string; error?: string; value?: string }) {
  return (
    <div className="ax-cms-label">
      <label htmlFor={"cms-" + path}>
        {def.label}
        {"required" in def && def.required && <span className="ax-req">*</span>}
      </label>
      {value !== undefined && "max" in def && <Counter value={value} max={def.max} />}
      {error && (
        <span className="ax-field-error" id={`cms-${path}-error`}>
          {error}
        </span>
      )}
    </div>
  )
}

export function FieldsEditor({
  fields,
  value,
  onChange,
  errors,
  prefix = "",
  disabled = false,
}: {
  fields: FieldDef[]
  value: Values
  onChange: (next: Values) => void
  errors: Record<string, string>
  prefix?: string
  disabled?: boolean
}) {
  const set = (key: string, v: unknown) => onChange({ ...value, [key]: v })

  return (
    <div className="ax-cms-fields">
      {fields.map((def) => {
        const path = prefix + def.key
        const error = errors[path]
        const raw = value[def.key]
        const help = "help" in def && def.help ? <p className="ax-field-help">{def.help}</p> : null
        const common = {
          id: "cms-" + path,
          disabled,
          "aria-invalid": !!error,
          "aria-describedby": error ? `cms-${path}-error` : undefined,
        }

        switch (def.type) {
          case "text":
          case "email":
          case "phone":
          case "url": {
            const str = typeof raw === "string" ? raw : ""
            return (
              <div key={def.key} className={"ax-cms-field" + (error ? " invalid" : "")}>
                <Label def={def} path={path} error={error} value={def.type === "text" ? str : undefined} />
                <input
                  {...common}
                  className={"ax-input plain" + (def.type === "url" ? " mono" : "")}
                  type={
                    def.type === "email" ? "email" : def.type === "phone" ? "tel" : def.type === "url" ? "url" : "text"
                  }
                  placeholder={def.type === "url" ? "https://" : undefined}
                  value={str}
                  onChange={(e) => set(def.key, def.type === "url" && !e.target.value.trim() ? null : e.target.value)}
                />
                {help}
              </div>
            )
          }
          case "textarea": {
            const str = typeof raw === "string" ? raw : ""
            return (
              <div key={def.key} className={"ax-cms-field wide" + (error ? " invalid" : "")}>
                <Label def={def} path={path} error={error} value={str} />
                <textarea
                  {...common}
                  className="ax-input plain"
                  rows={def.rows ?? 3}
                  value={str}
                  onChange={(e) => set(def.key, e.target.value)}
                />
                {help}
              </div>
            )
          }
          case "image":
            return (
              <div key={def.key} className={"ax-cms-field wide" + (error ? " invalid" : "")}>
                <Label def={def} path={path} error={error} />
                <ImageField
                  value={typeof raw === "string" ? raw : ""}
                  onChange={(v) => set(def.key, v)}
                  disabled={disabled}
                />
              </div>
            )
          case "icon":
            return (
              <div key={def.key} className="ax-cms-field wide">
                <Label def={def} path={path} error={error} />
                <div className="ax-icon-pick" role="radiogroup" aria-label={def.label}>
                  {(Object.keys(ICONS) as IconName[]).map((name) => (
                    <button
                      key={name}
                      type="button"
                      role="radio"
                      aria-checked={raw === name}
                      title={ICONS[name].label}
                      className={raw === name ? "on" : ""}
                      disabled={disabled}
                      onClick={() => set(def.key, name)}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {ICONS[name].paths.map((d) => (
                          <path key={d} d={d} />
                        ))}
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )
          case "strings": {
            const list = Array.isArray(raw) ? (raw as string[]) : []
            const update = (next: string[]) => set(def.key, next)
            return (
              <div key={def.key} className={"ax-cms-field wide" + (error ? " invalid" : "")}>
                <Label def={def} path={path} error={error} />
                <div className="ax-cms-strings">
                  {list.map((item, i) => {
                    const itemPath = `${path}.${i}`
                    return (
                      <div key={i} className={"ax-cms-string" + (errors[itemPath] ? " invalid" : "")}>
                        {def.long ? (
                          <textarea
                            className="ax-input plain"
                            rows={4}
                            value={item}
                            disabled={disabled}
                            aria-label={`${def.item} ${i + 1}`}
                            onChange={(e) => update(list.map((x, j) => (j === i ? e.target.value : x)))}
                          />
                        ) : (
                          <input
                            className="ax-input plain"
                            type={def.email ? "email" : "text"}
                            value={item}
                            disabled={disabled}
                            aria-label={`${def.item} ${i + 1}`}
                            onChange={(e) => update(list.map((x, j) => (j === i ? e.target.value : x)))}
                          />
                        )}
                        <ItemTools
                          index={i}
                          count={list.length}
                          min={def.min}
                          disabled={disabled}
                          onMove={(to) => update(move(list, i, to))}
                          onRemove={() => update(list.filter((_, j) => j !== i))}
                          label={def.item}
                        />
                        {errors[itemPath] && <span className="ax-field-error">{errors[itemPath]}</span>}
                        {!def.email && <Counter value={item} max={def.max} />}
                      </div>
                    )
                  })}
                  {list.length < def.limit && !disabled && (
                    <button type="button" className="ax-add-row" onClick={() => update([...list, ""])}>
                      <Plus /> Add {def.item}
                    </button>
                  )}
                </div>
              </div>
            )
          }
          case "list": {
            const list = Array.isArray(raw) ? (raw as Values[]) : []
            const update = (next: Values[]) => set(def.key, next)
            return (
              <div key={def.key} className={"ax-cms-field wide" + (error ? " invalid" : "")}>
                <Label def={def} path={path} error={error} />
                <div className="ax-cms-cards">
                  {list.map((item, i) => (
                    <div key={i} className="ax-cms-card">
                      <div className="ax-cms-card-head">
                        <span>
                          {def.item.charAt(0).toUpperCase() + def.item.slice(1)} {i + 1}
                          {typeof item.title === "string" && item.title && <b> · {item.title}</b>}
                          {typeof item.name === "string" && item.name && <b> · {item.name}</b>}
                        </span>
                        <ItemTools
                          index={i}
                          count={list.length}
                          min={def.min}
                          disabled={disabled}
                          onMove={(to) => update(move(list, i, to))}
                          onRemove={() => update(list.filter((_, j) => j !== i))}
                          label={def.item}
                        />
                      </div>
                      <FieldsEditor
                        fields={def.fields}
                        value={item}
                        onChange={(next) => update(list.map((x, j) => (j === i ? next : x)))}
                        errors={errors}
                        prefix={`${path}.${i}.`}
                        disabled={disabled}
                      />
                    </div>
                  ))}
                  {list.length < def.limit && !disabled && (
                    <button
                      type="button"
                      className="ax-add-row"
                      onClick={() => update([...list, emptyItem(def.fields)])}
                    >
                      <Plus /> Add {def.item}
                    </button>
                  )}
                </div>
              </div>
            )
          }
        }
      })}
    </div>
  )
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function ItemTools({
  index,
  count,
  min,
  disabled,
  onMove,
  onRemove,
  label,
}: {
  index: number
  count: number
  min: number
  disabled: boolean
  onMove: (to: number) => void
  onRemove: () => void
  label: string
}) {
  if (disabled) return null
  return (
    <span className="ax-item-tools">
      <button type="button" onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={`Move ${label} up`}>
        <ArrowUp />
      </button>
      <button
        type="button"
        onClick={() => onMove(index + 1)}
        disabled={index === count - 1}
        aria-label={`Move ${label} down`}
      >
        <ArrowDown />
      </button>
      <button
        type="button"
        className="danger"
        onClick={onRemove}
        disabled={count <= min}
        title={count <= min ? `At least ${min} needed` : undefined}
        aria-label={`Remove ${label}`}
      >
        <Trash2 />
      </button>
    </span>
  )
}

function ImageField({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  disabled: boolean
}) {
  const [picking, setPicking] = useState(false)
  return (
    <div className="ax-image-field">
      <div className="ax-image-thumb">
        {value ? <img src={mediaUrl(value)} alt="" /> : <ImagePlus aria-hidden="true" />}
      </div>
      <div className="ax-image-meta">
        <code>{value || "No photo chosen"}</code>
        {!disabled && (
          <button type="button" className="ax-btn ghost sm" onClick={() => setPicking(true)}>
            <ImagePlus /> {value ? "Change photo" : "Choose photo"}
          </button>
        )}
      </div>
      <ImagePicker
        open={picking}
        current={value}
        onClose={() => setPicking(false)}
        onPick={(url) => {
          onChange(url)
          setPicking(false)
        }}
      />
    </div>
  )
}
