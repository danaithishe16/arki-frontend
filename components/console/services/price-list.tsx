"use client"

/**
 * Prices of one service (the "Prices" tab of /services/view).
 *
 * GET /services/{id}/price-items (arki.services.service.read) returns every line: current, upcoming, ended and
 * switched off. Changing needs arki.services.price-list.update:
 *   - Add:            POST /services/{id}/price-items
 *   - Edit:           PUT  /services/{id}/price-items/{price_id} (fix a mistake)
 *   - Change price:   PUT old {valid_to: day before} + POST new from that day — so invoices made earlier keep
 *                     the price they used (the backend's advice in router.py)
 *   - Switch off:     DELETE /services/{id}/price-items/{price_id} (kept for history, never deleted)
 * Amounts are Ethiopian Birr; VAT is 15 % unless changed. "With VAT" is worked out here only for the preview;
 * the backend calculates the stored value.
 */

import { useMemo, useState, type FormEvent } from "react"
import { CalendarClock, History, Loader2, Pencil, Plus, Power } from "lucide-react"

import { cleanText, emptyText, LocalizedInput } from "@/components/console/services/localized"
import { Drawer, Empty, Field, Panel, SkelRows } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type LocalizedText, type PriceItem, type PriceUnit } from "@/lib/api"
import {
  addisToday,
  formatBirr,
  PRICE_STATE_LABEL,
  priceState,
  UNIT_LABEL,
  withVat,
  type PriceState,
} from "@/lib/services"
import { useApi } from "@/lib/use-api"

type Mode = { kind: "new" } | { kind: "edit"; item: PriceItem } | { kind: "change"; item: PriceItem }

type Values = {
  name: LocalizedText
  unit: PriceUnit
  unit_price: string
  vat_rate: string
  valid_from: string
  valid_to: string
  display_order: string
}

const today = () => addisToday()
const tomorrow = () => addisToday(1)
/** "2026-12-10" → "2026-12-09" (dates only, no time zone surprises). */
function dayBefore(iso: string): string {
  const d = new Date(iso + "T00:00:00Z")
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
const shortDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

const STATE_BADGE: Record<PriceState, string> = { current: "active", upcoming: "blue", ended: "grey", off: "inactive" }
const ORDER: Record<PriceState, number> = { current: 0, upcoming: 1, ended: 2, off: 3 }

export function PriceList({ serviceId, canEdit }: { serviceId: string; canEdit: boolean }) {
  const prices = useApi<PriceItem[]>(`/services/${serviceId}/price-items`)
  const [mode, setMode] = useState<Mode | null>(null)
  const [values, setValues] = useState<Values | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPast, setShowPast] = useState(false)

  const sorted = useMemo(() => {
    const list = (prices.data ?? []).map((p) => ({ p, state: priceState(p) }))
    list.sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.p.display_order - b.p.display_order)
    return list
  }, [prices.data])
  const live = sorted.filter((x) => x.state === "current" || x.state === "upcoming")
  const past = sorted.filter((x) => x.state === "ended" || x.state === "off")

  function open(next: Mode) {
    const item = next.kind === "new" ? null : next.item
    setValues({
      name: item ? { en: item.name.en, am: item.name.am ?? "" } : emptyText(),
      unit: item?.unit ?? "visit",
      unit_price: item ? Number(item.unit_price).toFixed(2) : "",
      vat_rate: item ? Number(item.vat_rate).toString() : "15",
      valid_from: next.kind === "edit" ? next.item.valid_from : next.kind === "change" ? tomorrow() : today(),
      valid_to: next.kind === "edit" ? (next.item.valid_to ?? "") : "",
      display_order: String(item?.display_order ?? prices.data?.length ?? 0),
    })
    setErrors({})
    setFormError(null)
    setMode(next)
  }

  function check(v: Values): Record<string, string> {
    const out: Record<string, string> = {}
    if (!v.name.en.trim()) out["name.en"] = "Name the price line, e.g. Overhead tank up to 5 m³."
    const price = Number(v.unit_price)
    if (v.unit_price.trim() === "" || !(price >= 0) || !/^\d+(\.\d{1,2})?$/.test(v.unit_price.trim()))
      out.unit_price = "An amount in Birr, up to 2 decimals, e.g. 2500 or 2500.50."
    const vat = Number(v.vat_rate)
    if (v.vat_rate.trim() === "" || !(vat >= 0 && vat <= 100)) out.vat_rate = "A percentage from 0 to 100."
    if (!v.valid_from) out.valid_from = "Choose the first day of this price."
    if (v.valid_to && v.valid_from && v.valid_to < v.valid_from) out.valid_to = "Must be on or after the start date."
    if (mode?.kind === "change" && v.valid_from <= mode.item.valid_from)
      out.valid_from = `Must be after ${shortDate(mode.item.valid_from)}, when the old price started.`
    return out
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!values || !mode) return
    const problems = check(values)
    setErrors(problems)
    setFormError(Object.keys(problems).length ? "Please correct the fields marked in red." : null)
    if (Object.keys(problems).length) return

    const body = {
      name: cleanText(values.name),
      unit: values.unit,
      unit_price: Number(values.unit_price).toFixed(2),
      vat_rate: Number(values.vat_rate).toFixed(2),
      valid_from: values.valid_from,
      valid_to: values.valid_to || null,
      display_order: Number(values.display_order) || 0,
    }
    setSaving(true)
    try {
      const base = `/services/${serviceId}/price-items`
      if (mode.kind === "edit") {
        await api(`${base}/${mode.item.id}`, { method: "PUT", body })
      } else if (mode.kind === "change") {
        // End the old line the day before, then add the new one. If the second call fails the old price has
        // still ended, so say so plainly.
        // Only shorten the old line; if it already ends before the new start, leave its end date alone.
        const end = dayBefore(values.valid_from)
        if (!mode.item.valid_to || mode.item.valid_to > end)
          await api(`${base}/${mode.item.id}`, { method: "PUT", body: { valid_to: end } })
        try {
          await api(`${base}`, { method: "POST", body })
        } catch (err) {
          prices.reload()
          throw err instanceof ApiError
            ? new ApiError(
                err.status,
                err.code,
                `The old price now ends on ${shortDate(dayBefore(values.valid_from))}, but the new price was not saved: ${err.message}`,
                err.details,
              )
            : err
        }
      } else {
        await api(base, { method: "POST", body })
      }
      setMode(null)
      prices.reload()
    } catch (err) {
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
    } finally {
      setSaving(false)
    }
  }

  async function switchOff(item: PriceItem) {
    if (!window.confirm(`Switch off "${item.name.en}"? It stays in the history and can no longer be used.`)) return
    setError(null)
    try {
      await api(`/services/${serviceId}/price-items/${item.id}`, { method: "DELETE" })
      prices.reload()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    }
  }

  const row = ({ p, state }: { p: PriceItem; state: PriceState }) => (
    <tr key={p.id} className={state === "ended" || state === "off" ? "ax-row-muted" : ""}>
      <td>
        <span className="ax-cell-main">{p.name.en}</span>
        {p.name.am && (
          <div className="ax-cell-sub" lang="am">
            {p.name.am}
          </div>
        )}
      </td>
      <td className="ax-num">
        <span className="ax-cell-main">{formatBirr(p.unit_price)}</span>
        <div className="ax-cell-sub">per {UNIT_LABEL[p.unit] ?? p.unit}</div>
      </td>
      <td className="ax-num ax-hide-sm">
        <span className="ax-cell-main">{formatBirr(p.price_with_vat)}</span>
        <div className="ax-cell-sub">VAT {Number(p.vat_rate)} %</div>
      </td>
      <td className="ax-hide-md ax-cell-sub">
        {shortDate(p.valid_from)} → {p.valid_to ? shortDate(p.valid_to) : "no end"}
      </td>
      <td>
        <span className={"ax-badge " + STATE_BADGE[state]}>{PRICE_STATE_LABEL[state]}</span>
      </td>
      {canEdit && (
        <td>
          {state !== "off" && (
            <span className="ax-row-actions">
              {state === "current" && (
                <button
                  type="button"
                  className="ax-icon-btn"
                  title="Change the price from a date"
                  aria-label={`Change the price of ${p.name.en} from a date`}
                  onClick={() => open({ kind: "change", item: p })}
                >
                  <CalendarClock />
                </button>
              )}
              <button
                type="button"
                className="ax-icon-btn"
                title="Edit (to fix a mistake)"
                aria-label={`Edit ${p.name.en}`}
                onClick={() => open({ kind: "edit", item: p })}
              >
                <Pencil />
              </button>
              <button
                type="button"
                className="ax-icon-btn danger"
                title="Switch off"
                aria-label={`Switch off ${p.name.en}`}
                onClick={() => switchOff(p)}
              >
                <Power />
              </button>
            </span>
          )}
        </td>
      )}
    </tr>
  )

  const table = (rows: typeof sorted) => (
    <div className="ax-table-wrap">
      <table className="ax-table">
        <thead>
          <tr>
            <th>Price line</th>
            <th className="ax-num">Price</th>
            <th className="ax-num ax-hide-sm">With VAT</th>
            <th className="ax-hide-md">Valid</th>
            <th>Status</th>
            {canEdit && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>{rows.map(row)}</tbody>
      </table>
    </div>
  )

  const preview = values ? withVat(values.unit_price, values.vat_rate) : 0
  const title =
    mode?.kind === "edit" ? "Edit price line" : mode?.kind === "change" ? "Change the price" : "New price line"

  return (
    <Panel
      title="Prices"
      sub="In Birr. The website and quotes use the current lines."
      action={
        canEdit && (
          <button type="button" className="ax-btn ghost sm" onClick={() => open({ kind: "new" })}>
            <Plus /> Add price
          </button>
        )
      }
    >
      {error && (
        <div className="ax-notice error" role="alert" style={{ margin: "0 22px 14px" }}>
          <span>{error}</span>
        </div>
      )}
      {prices.loading && !prices.data ? (
        <SkelRows rows={3} h={30} />
      ) : prices.error ? (
        <Empty title="Could not load prices" text={prices.error.message} />
      ) : !sorted.length ? (
        <Empty title="No prices yet" text="Add the first price line, e.g. one overhead tank, per visit." />
      ) : (
        <>
          {live.length ? (
            table(live)
          ) : (
            <Empty title="No current price" text="Every line has ended or is switched off." />
          )}
          {past.length > 0 && (
            <div className="ax-past">
              <button type="button" className="ax-link-btn" onClick={() => setShowPast((v) => !v)}>
                <History /> {showPast ? "Hide" : "Show"} past and switched-off prices ({past.length})
              </button>
              {showPast && table(past)}
            </div>
          )}
        </>
      )}

      <Drawer
        open={!!mode}
        onClose={() => setMode(null)}
        title={title}
        sub={
          mode?.kind === "change"
            ? `Now ${formatBirr(mode.item.unit_price)} per ${UNIT_LABEL[mode.item.unit]}. The old price ends the day before the new one starts.`
            : mode?.kind === "edit"
              ? "To change a price from a date, use “Change the price” instead, so earlier invoices keep their price."
              : "One line of the price list"
        }
        footer={
          <>
            <button type="button" className="ax-btn ghost" onClick={() => setMode(null)}>
              Cancel
            </button>
            <button type="submit" form="price-form" className="ax-btn" disabled={saving}>
              {saving && <Loader2 className="ax-spin" />} {mode?.kind === "new" ? "Add price" : "Save"}
            </button>
          </>
        }
      >
        {values && (
          <form id="price-form" onSubmit={submit} noValidate>
            {formError && (
              <div className="ax-notice error" role="alert" style={{ marginBottom: 16 }}>
                <span>{formError}</span>
              </div>
            )}
            <div className="ax-form-grid">
              {mode?.kind !== "change" && (
                <>
                  <LocalizedInput
                    id="price-name"
                    label="Name"
                    value={values.name}
                    onChange={(name) => setValues({ ...values, name })}
                    errors={errors}
                    path="name"
                    required
                    max={300}
                  />
                  <Field label="Per" htmlFor="price-unit" help="What one price covers">
                    <select
                      id="price-unit"
                      className="ax-input plain"
                      value={values.unit}
                      onChange={(e) => setValues({ ...values, unit: e.target.value as PriceUnit })}
                    >
                      {(Object.keys(UNIT_LABEL) as PriceUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {UNIT_LABEL[u]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Order" htmlFor="price-order" help="Smaller numbers come first">
                    <input
                      id="price-order"
                      className="ax-input plain"
                      type="number"
                      min={0}
                      max={1000}
                      value={values.display_order}
                      onChange={(e) => setValues({ ...values, display_order: e.target.value })}
                    />
                  </Field>
                </>
              )}
              <Field label="Price without VAT (Birr)" htmlFor="price-amount" error={errors.unit_price} required>
                <input
                  id="price-amount"
                  className="ax-input plain ax-num"
                  inputMode="decimal"
                  placeholder="2500.00"
                  value={values.unit_price}
                  aria-invalid={!!errors.unit_price}
                  onChange={(e) => setValues({ ...values, unit_price: e.target.value.replace(",", ".") })}
                />
              </Field>
              <Field label="VAT %" htmlFor="price-vat" error={errors.vat_rate}>
                <input
                  id="price-vat"
                  className="ax-input plain ax-num"
                  inputMode="decimal"
                  value={values.vat_rate}
                  aria-invalid={!!errors.vat_rate}
                  onChange={(e) => setValues({ ...values, vat_rate: e.target.value.replace(",", ".") })}
                />
              </Field>
              <div className="ax-price-preview wide" aria-live="polite">
                <span>Customer pays</span>
                <strong>{formatBirr(preview)}</strong>
                <small>
                  per {UNIT_LABEL[values.unit]} · {formatBirr(Number(values.unit_price) || 0)} + VAT{" "}
                  {Number(values.vat_rate) || 0} %
                </small>
              </div>
              <Field
                label={mode?.kind === "change" ? "New price starts on" : "Valid from"}
                htmlFor="price-from"
                error={errors.valid_from}
                required
              >
                <input
                  id="price-from"
                  className="ax-input plain"
                  type="date"
                  value={values.valid_from}
                  aria-invalid={!!errors.valid_from}
                  onChange={(e) => setValues({ ...values, valid_from: e.target.value })}
                />
              </Field>
              <Field label="Valid until" htmlFor="price-to" error={errors.valid_to} help="Leave empty for no end date">
                <input
                  id="price-to"
                  className="ax-input plain"
                  type="date"
                  value={values.valid_to}
                  min={values.valid_from}
                  aria-invalid={!!errors.valid_to}
                  onChange={(e) => setValues({ ...values, valid_to: e.target.value })}
                />
              </Field>
            </div>
          </form>
        )}
      </Drawer>
    </Panel>
  )
}
