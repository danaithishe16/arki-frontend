"use client"

/**
 * Booking form of one service (the "Booking form" tab of /services/view): the questions a customer answers when
 * booking on the website. The backend checks every answer against this form (validate_answers in
 * app/modules/services/forms.py), so what is built here is exactly what is enforced.
 *
 * GET  /services/{id}/form-schema            current version (404 = no form yet)
 * GET  /services/{id}/form-schema/versions   every version, newest first
 * PUT  /services/{id}/form-schema {fields}   saves as a NEW version and makes it current (old ones are kept)
 * Reading needs arki.services.service.read; saving needs arki.services.form-schema.update.
 *
 * Left: the questions (open one to edit it). Right: a live preview in English or Amharic.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Copy,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react"

import { emptyText, LocalizedInput } from "@/components/console/services/localized"
import { Drawer, Empty, Field, SkelRows } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type FormField, type FormFieldType, type FormSchema } from "@/lib/api"
import { timeAgo } from "@/lib/format"
import { cleanForm, FIELD_TYPE_LABEL, formProblems, hasOptions, limitsLabel, t, toKey } from "@/lib/services"
import { useApi } from "@/lib/use-api"

/** A starting point for a service with no form: the questions every booking needs. */
const STARTER: FormField[] = [
  {
    key: "site_address",
    type: "textarea",
    label: { en: "Site address" },
    help: { en: "City, sub-city, woreda and a landmark" },
    required: true,
    max: 500,
  },
  { key: "preferred_date", type: "date", label: { en: "Preferred date" }, required: false },
  { key: "notes", type: "textarea", label: { en: "Anything else we should know?" }, required: false, max: 2000 },
]

const newField = (n: number): FormField => ({
  key: `question_${n}`,
  type: "text",
  label: emptyText(),
  help: emptyText(),
  required: false,
})

/** Copy with every optional part present, so the inputs always have a value to show. */
function editable(fields: FormField[]): FormField[] {
  return fields.map((f) => ({
    ...f,
    label: { en: f.label.en, am: f.label.am ?? "" },
    help: { en: f.help?.en ?? "", am: f.help?.am ?? "" },
    required: !!f.required,
    min: f.min ?? null,
    max: f.max ?? null,
    options: f.options?.map((o) => ({ value: o.value, label: { en: o.label.en, am: o.label.am ?? "" } })) ?? null,
  }))
}

const same = (a: FormField[], b: FormField[]) => JSON.stringify(cleanForm(a)) === JSON.stringify(cleanForm(b))

export function FormBuilder({
  serviceId,
  canEdit,
  onSaved,
}: {
  serviceId: string
  canEdit: boolean
  onSaved: (version: number) => void
}) {
  const current = useApi<FormSchema>(`/services/${serviceId}/form-schema`)
  const [historyOpen, setHistoryOpen] = useState(false)
  const versions = useApi<FormSchema[]>(historyOpen ? `/services/${serviceId}/form-schema/versions` : null)

  const noForm = current.error instanceof ApiError && current.error.status === 404
  const saved = useMemo(() => editable(current.data?.schema.fields ?? []), [current.data])
  const [fields, setFields] = useState<FormField[]>([])
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [lang, setLang] = useState<"en" | "am">("en")
  const listRef = useRef<HTMLOListElement>(null)

  // Load the saved form into the editor (again after each save).
  useEffect(() => {
    setFields(saved)
    setErrors({})
    setFormError(null)
  }, [saved])

  const dirty = !same(fields, saved)
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function update(i: number, next: FormField) {
    setFields((list) => list.map((f, j) => (j === i ? next : f)))
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= fields.length) return
    const next = [...fields]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    setFields(next)
    setOpenIndex((o) => (o === from ? to : o === to ? from : o))
    setErrors({})
  }

  function add() {
    let n = fields.length + 1
    while (fields.some((f) => f.key === `question_${n}`)) n++
    setFields([...fields, newField(n)])
    setOpenIndex(fields.length)
    setTimeout(() => listRef.current?.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "center" }), 50)
  }

  function duplicate(i: number) {
    const f = fields[i]
    let key = f.key + "_copy"
    while (fields.some((x) => x.key === key)) key += "_1"
    const next = [...fields]
    next.splice(i + 1, 0, { ...structuredClone(f), key: key.slice(0, 50) })
    setFields(next)
    setOpenIndex(i + 1)
  }

  async function save() {
    const problems = formProblems(fields)
    setErrors(problems)
    setNotice(null)
    if (Object.keys(problems).length) {
      setFormError(problems._form ?? "Some questions need attention — they are marked in red.")
      const firstBad = Object.keys(problems).find((k) => k.startsWith("fields."))
      if (firstBad) setOpenIndex(Number(firstBad.split(".")[1]))
      return
    }
    setFormError(null)
    setSaving(true)
    try {
      const out = await api<FormSchema>(`/services/${serviceId}/form-schema`, {
        method: "PUT",
        body: cleanForm(fields),
      })
      setNotice(`Saved as version ${out.version}. New bookings use it from now on.`)
      setOpenIndex(null)
      current.reload()
      versions.reload()
      onSaved(out.version)
    } catch (err) {
      const byField = fieldErrors(err)
      setErrors(byField)
      setFormError(
        byField._form ??
          (Object.keys(byField).length
            ? "Some questions need attention — they are marked in red."
            : err instanceof ApiError
              ? err.message
              : "Something went wrong."),
      )
    } finally {
      setSaving(false)
    }
  }

  if (current.loading && !current.data && !current.error) return <SkelRows rows={5} h={40} />
  if (current.error && !noForm) return <Empty title="Could not load the booking form" text={current.error.message} />

  const version = current.data?.version
  // "fields.2" (a rule about the whole question) or "fields.2.key" (one part of it).
  const hasErrors = (i: number) => Object.keys(errors).some((k) => k === `fields.${i}` || k.startsWith(`fields.${i}.`))

  return (
    <>
      <div className="ax-fb-head">
        <div>
          <strong>{version ? `Version ${version}` : "No booking form yet"}</strong>
          <span>
            {version
              ? `Saved ${timeAgo(current.data!.created_at)} · ${saved.length} question${saved.length === 1 ? "" : "s"}. Saving makes a new version; bookings already made keep the version they used.`
              : "Without a form the website cannot take bookings for this service."}
          </span>
        </div>
        {version && (
          <button type="button" className="ax-btn ghost sm" onClick={() => setHistoryOpen(true)}>
            <History /> History
          </button>
        )}
      </div>

      {notice && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 16 }}>
          <CheckCircle2 />
          <span>{notice}</span>
        </div>
      )}
      {formError && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 16 }}>
          <span>{formError}</span>
        </div>
      )}

      <div className="ax-fb">
        <div className="ax-fb-edit">
          {fields.length === 0 ? (
            <div className="ax-card">
              <Empty
                title="No questions yet"
                text="Start with the questions every booking needs, then add your own."
                action={
                  canEdit && (
                    <div className="ax-inline" style={{ justifyContent: "center" }}>
                      <button type="button" className="ax-btn" onClick={() => setFields(editable(STARTER))}>
                        Start with address, date and notes
                      </button>
                      <button type="button" className="ax-btn ghost" onClick={add}>
                        <Plus /> Empty question
                      </button>
                    </div>
                  )
                }
              />
            </div>
          ) : (
            <ol className="ax-fb-list" ref={listRef}>
              {fields.map((f, i) => (
                <li key={i} className={"ax-fb-q" + (openIndex === i ? " open" : "") + (hasErrors(i) ? " invalid" : "")}>
                  <div className="ax-fb-q-head">
                    <button
                      type="button"
                      className="ax-fb-q-toggle"
                      aria-expanded={openIndex === i}
                      onClick={() => setOpenIndex(openIndex === i ? null : i)}
                    >
                      <span className="ax-fb-num">{i + 1}</span>
                      <span className="ax-fb-q-title">
                        {f.label.en || <em>New question</em>}
                        {f.required && <span className="ax-req"> *</span>}
                      </span>
                      <span className="ax-fb-type">{FIELD_TYPE_LABEL[f.type]}</span>
                      <ChevronDown className="ax-fb-chev" aria-hidden="true" />
                    </button>
                    {canEdit && (
                      <span className="ax-item-tools">
                        <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up">
                          <ArrowUp />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(i, i + 1)}
                          disabled={i === fields.length - 1}
                          aria-label="Move down"
                        >
                          <ArrowDown />
                        </button>
                        <button type="button" onClick={() => duplicate(i)} aria-label="Duplicate" title="Duplicate">
                          <Copy />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => {
                            setFields(fields.filter((_, j) => j !== i))
                            setOpenIndex(null)
                            setErrors({})
                          }}
                          aria-label="Remove question"
                          title="Remove"
                        >
                          <Trash2 />
                        </button>
                      </span>
                    )}
                  </div>
                  {openIndex === i && (
                    <QuestionEditor
                      index={i}
                      field={f}
                      onChange={(next) => update(i, next)}
                      errors={errors}
                      disabled={!canEdit}
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
          {canEdit && fields.length > 0 && fields.length < 50 && (
            <button type="button" className="ax-add-row" onClick={add}>
              <Plus /> Add question
            </button>
          )}
        </div>

        <aside className="ax-fb-preview" aria-label="Preview">
          <div className="ax-fb-preview-head">
            <span>What the customer sees</span>
            <div className="ax-tabs" role="tablist" aria-label="Preview language">
              <button
                type="button"
                role="tab"
                aria-selected={lang === "en"}
                className={lang === "en" ? "on" : ""}
                onClick={() => setLang("en")}
              >
                English
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={lang === "am"}
                className={lang === "am" ? "on" : ""}
                onClick={() => setLang("am")}
              >
                አማርኛ
              </button>
            </div>
          </div>
          <FormPreview fields={fields} lang={lang} />
        </aside>
      </div>

      {canEdit && dirty && (
        <div className="ax-savebar" role="region" aria-label="Unsaved changes">
          <span>
            <b>Unsaved changes</b> to the booking form
          </span>
          <span className="ax-inline">
            <button
              type="button"
              className="ax-btn ghost sm"
              onClick={() => {
                setFields(saved)
                setErrors({})
                setFormError(null)
                setOpenIndex(null)
              }}
            >
              <RotateCcw /> Undo
            </button>
            <button type="button" className="ax-btn sm" onClick={save} disabled={saving}>
              {saving && <Loader2 className="ax-spin" />} Save as version {(version ?? 0) + 1}
            </button>
          </span>
        </div>
      )}

      <Drawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Booking form history"
        sub="Every saved version. Loading one puts it in the editor; saving it makes a new version."
      >
        {versions.loading && !versions.data ? (
          <SkelRows rows={3} h={40} />
        ) : versions.error ? (
          <Empty title="Could not load the history" text={versions.error.message} />
        ) : (
          <ul className="ax-versions">
            {(versions.data ?? []).map((v) => (
              <li key={v.version}>
                <div>
                  <strong>
                    Version {v.version}
                    {v.is_current && <span className="ax-badge active">Current</span>}
                  </strong>
                  <small>
                    {new Date(v.created_at).toLocaleString("en-GB")} · {v.schema.fields.length} questions:{" "}
                    {v.schema.fields.map((f) => f.label.en).join(", ")}
                  </small>
                </div>
                {canEdit && !v.is_current && (
                  <button
                    type="button"
                    className="ax-btn ghost sm"
                    onClick={() => {
                      setFields(editable(v.schema.fields))
                      setHistoryOpen(false)
                      setOpenIndex(null)
                      setErrors({})
                      setNotice(`Version ${v.version} is in the editor. Save it to make it current again.`)
                    }}
                  >
                    <RotateCcw /> Load
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Drawer>
    </>
  )
}

function QuestionEditor({
  index,
  field: f,
  onChange,
  errors,
  disabled,
}: {
  index: number
  field: FormField
  onChange: (next: FormField) => void
  errors: Record<string, string>
  disabled: boolean
}) {
  const at = `fields.${index}.`
  const id = `fb-${index}`
  const limits = limitsLabel(f.type)
  // The answer name follows the English question until someone types their own.
  const autoKey = !f.key || /^question_\d+$/.test(f.key) || f.key === toKey(f.label.en)

  function setType(type: FormFieldType) {
    const next: FormField = { ...f, type }
    if (hasOptions(type) && !f.options?.length) next.options = [{ value: "", label: { en: "", am: "" } }]
    if (!limitsLabel(type)) {
      next.min = null
      next.max = null
    }
    onChange(next)
  }

  const options = f.options ?? []
  const setOption = (j: number, label: { en: string; am?: string | null }) =>
    onChange({
      ...f,
      options: options.map((o, k) =>
        k === j
          ? {
              label,
              value:
                !o.value || o.value === toKey(o.label.en).replace(/^q_/, "")
                  ? toKey(label.en).replace(/^q_/, "")
                  : o.value,
            }
          : o,
      ),
    })

  return (
    <fieldset className="ax-fb-body" disabled={disabled}>
      {errors[`fields.${index}`] && (
        <p className="ax-field-error" role="alert" style={{ marginBottom: 12 }}>
          {errors[`fields.${index}`]}
        </p>
      )}
      <div className="ax-form-grid">
        <LocalizedInput
          id={id + "-label"}
          label="Question"
          value={{ en: f.label.en, am: f.label.am ?? "" }}
          onChange={(label) => onChange({ ...f, label, key: autoKey ? toKey(label.en) || f.key : f.key })}
          errors={errors}
          path={at + "label"}
          required
          max={300}
        />
        <LocalizedInput
          id={id + "-help"}
          label="Hint under the question"
          value={{ en: f.help?.en ?? "", am: f.help?.am ?? "" }}
          onChange={(help) => onChange({ ...f, help })}
          errors={errors}
          path={at + "help"}
          max={300}
        />
        <Field label="Answer type" htmlFor={id + "-type"}>
          <select
            id={id + "-type"}
            className="ax-input plain"
            value={f.type}
            onChange={(e) => setType(e.target.value as FormFieldType)}
          >
            {(Object.keys(FIELD_TYPE_LABEL) as FormFieldType[]).map((type) => (
              <option key={type} value={type}>
                {FIELD_TYPE_LABEL[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Answer name"
          htmlFor={id + "-key"}
          error={errors[at + "key"]}
          help="How the answer is stored and shown on the request. Changing it later does not rename old answers."
        >
          <input
            id={id + "-key"}
            className="ax-input plain mono"
            value={f.key}
            maxLength={50}
            aria-invalid={!!errors[at + "key"]}
            onChange={(e) => onChange({ ...f, key: e.target.value.toLowerCase().replace(/[\s-]+/g, "_") })}
          />
        </Field>
        <label className="ax-check wide">
          <input
            type="checkbox"
            checked={!!f.required}
            onChange={(e) => onChange({ ...f, required: e.target.checked })}
          />
          {f.type === "checkbox" ? "Must be ticked (e.g. accept the terms)" : "The customer must answer"}
        </label>

        {limits && (
          <>
            <Field label={limits.min} htmlFor={id + "-min"} error={errors[at + "min"]}>
              <input
                id={id + "-min"}
                className="ax-input plain"
                type="number"
                value={f.min ?? ""}
                onChange={(e) => onChange({ ...f, min: e.target.value === "" ? null : Number(e.target.value) })}
              />
            </Field>
            <Field label={limits.max} htmlFor={id + "-max"} error={errors[at + "max"]}>
              <input
                id={id + "-max"}
                className="ax-input plain"
                type="number"
                value={f.max ?? ""}
                aria-invalid={!!errors[at + "max"]}
                onChange={(e) => onChange({ ...f, max: e.target.value === "" ? null : Number(e.target.value) })}
              />
            </Field>
          </>
        )}

        {hasOptions(f.type) && (
          <div className={"ax-field wide" + (errors[at + "options"] ? " invalid" : "")}>
            <span className="ax-label">Choices</span>
            <div className="ax-fb-options">
              {options.map((o, j) => {
                const err = errors[`${at}options.${j}.label`] ?? errors[`${at}options.${j}.value`]
                return (
                  <div key={j} className={"ax-fb-option" + (err ? " invalid" : "")}>
                    <input
                      className="ax-input plain"
                      placeholder={`Choice ${j + 1}`}
                      aria-label={`Choice ${j + 1}`}
                      value={o.label.en}
                      onChange={(e) => setOption(j, { ...o.label, en: e.target.value })}
                    />
                    <input
                      className="ax-input plain"
                      lang="am"
                      placeholder="Amharic (optional)"
                      aria-label={`Choice ${j + 1} in Amharic`}
                      value={o.label.am ?? ""}
                      onChange={(e) => setOption(j, { ...o.label, am: e.target.value })}
                    />
                    <input
                      className="ax-input plain mono"
                      placeholder="value"
                      aria-label={`Stored value of choice ${j + 1}`}
                      title="Stored value"
                      value={o.value}
                      maxLength={50}
                      onChange={(e) =>
                        onChange({
                          ...f,
                          options: options.map((x, k) => (k === j ? { ...x, value: e.target.value.toLowerCase() } : x)),
                        })
                      }
                    />
                    <span className="ax-item-tools">
                      <button
                        type="button"
                        className="danger"
                        disabled={options.length <= 1}
                        onClick={() => onChange({ ...f, options: options.filter((_, k) => k !== j) })}
                        aria-label={`Remove choice ${j + 1}`}
                      >
                        <Trash2 />
                      </button>
                    </span>
                    {err && <span className="ax-field-error">{err}</span>}
                  </div>
                )
              })}
              {options.length < 50 && (
                <button
                  type="button"
                  className="ax-add-row"
                  onClick={() => onChange({ ...f, options: [...options, { value: "", label: { en: "", am: "" } }] })}
                >
                  <Plus /> Add choice
                </button>
              )}
            </div>
            {errors[at + "options"] && <span className="ax-field-error">{errors[at + "options"]}</span>}
          </div>
        )}
      </div>
    </fieldset>
  )
}

/** The form as a visitor would see it. Inputs work, but nothing is sent. */
export function FormPreview({ fields, lang }: { fields: FormField[]; lang: "en" | "am" }) {
  if (!fields.length) return <p className="ax-cell-sub">The questions you add appear here.</p>
  return (
    <form className="ax-fb-form" onSubmit={(e) => e.preventDefault()} lang={lang}>
      {fields.map((f, i) => {
        const id = `pv-${i}`
        const label = t(f.label, lang) || "…"
        const help = t(f.help, lang)
        const opts = f.options ?? []
        return (
          <div key={i} className="ax-fb-form-field">
            {f.type !== "checkbox" && (
              <label htmlFor={id}>
                {label}
                {f.required && <span className="ax-req"> *</span>}
              </label>
            )}
            {f.type === "textarea" ? (
              <textarea id={id} rows={3} maxLength={f.max ?? undefined} />
            ) : f.type === "select" ? (
              <select id={id} defaultValue="">
                <option value="" disabled>
                  {lang === "am" ? "ይምረጡ…" : "Choose…"}
                </option>
                {opts.map((o, j) => (
                  <option key={j}>{t(o.label, lang) || "…"}</option>
                ))}
              </select>
            ) : f.type === "multiselect" ? (
              <div className="ax-fb-form-choices" id={id}>
                {opts.map((o, j) => (
                  <label key={j}>
                    <input type="checkbox" /> {t(o.label, lang) || "…"}
                  </label>
                ))}
              </div>
            ) : f.type === "checkbox" ? (
              <label className="ax-fb-form-tick">
                <input id={id} type="checkbox" /> {label}
                {f.required && <span className="ax-req"> *</span>}
              </label>
            ) : (
              <input
                id={id}
                type={f.type === "phone" ? "tel" : f.type === "text" ? "text" : f.type}
                min={f.type === "number" ? (f.min ?? undefined) : undefined}
                max={f.type === "number" ? (f.max ?? undefined) : undefined}
                maxLength={f.type === "text" ? (f.max ?? undefined) : undefined}
                placeholder={f.type === "phone" ? "+251 9…" : undefined}
              />
            )}
            {help && <small>{help}</small>}
          </div>
        )
      })}
      <button type="submit" className="ax-fb-form-submit" disabled>
        {lang === "am" ? "ይላኩ" : "Send booking request"}
      </button>
    </form>
  )
}
