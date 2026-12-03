"use client"

/**
 * Small building blocks shared by console pages: page header, panel, skeleton, empty state, form field,
 * side drawer, pagination and status badge. Styles are in console.css (ax- classes).
 */

import { useEffect, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

export function PageHeader({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  sub?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="ax-page-head">
      <div style={{ minWidth: 0 }}>
        {eyebrow && <span className="ax-eyebrow">{eyebrow}</span>}
        <h1 className="ax-h1">{title}</h1>
        {sub && <p className="ax-lead">{sub}</p>}
      </div>
      {actions && <div className="ax-page-actions">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  sub,
  action,
  children,
}: {
  title: string
  sub?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="ax-card">
      <div className="ax-panel-head">
        <div>
          <h2 className="ax-panel-title">{title}</h2>
          {sub && <p className="ax-panel-sub">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Skel({ w = "100%", h = 14 }: { w?: number | string; h?: number }) {
  return <span className="ax-skel" style={{ width: w, height: h }} />
}

/** A few skeleton bars inside a panel while it loads. */
export function SkelRows({ rows = 4, h = 20 }: { rows?: number; h?: number }) {
  return (
    <div style={{ padding: "6px 22px 22px", display: "grid", gap: 14 }}>
      {Array.from({ length: rows }, (_, i) => (
        <Skel key={i} h={h} />
      ))}
    </div>
  )
}

export function Empty({ title, text, action }: { title: string; text: ReactNode; action?: ReactNode }) {
  return (
    <div className="ax-empty">
      <strong>{title}</strong>
      {text}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={"ax-badge " + status}>{status}</span>
}

/** Label + input + help or error text. `error` turns the field red and is read out by screen readers. */
export function Field({
  label,
  htmlFor,
  error,
  help,
  required,
  wide,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  help?: string
  required?: boolean
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div className={"ax-field" + (wide ? " wide" : "") + (error ? " invalid" : "")}>
      <label className="ax-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="ax-req"> *</span>}
      </label>
      {children}
      {error ? (
        <span className="ax-field-error" id={htmlFor + "-error"} role="alert">
          {error}
        </span>
      ) : (
        help && <span className="ax-field-help">{help}</span>
      )}
    </div>
  )
}

/**
 * A panel that slides in from the right, used for create/edit forms. Escape or the backdrop closes it; focus
 * moves into the panel when it opens so keyboard users start inside the form.
 */
export function Drawer({
  open,
  title,
  sub,
  onClose,
  footer,
  children,
}: {
  open: boolean
  title: string
  sub?: string
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  // Kept in a ref: the parent passes a new function each render, and the effect below must run only on open.
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current()
    document.addEventListener("keydown", onKey)
    const first = panelRef.current?.querySelector<HTMLElement>(
      ".ax-drawer-body input:not([type=hidden]), .ax-drawer-body select, .ax-drawer-body textarea",
    )
    first?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
    }
  }, [open])

  if (!open) return null
  // Rendered into <body>: the page content has an entry animation (transform), and a transformed parent would
  // trap `position: fixed`, putting the drawer under the topbar and moving it with the scroll.
  return createPortal(
    <div className="ax ax-drawer-root">
      <div className="ax-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="ax-drawer" role="dialog" aria-modal="true" aria-label={title} ref={panelRef}>
        <div className="ax-drawer-head">
          <div>
            <h2 className="ax-drawer-title">{title}</h2>
            {sub && <p className="ax-drawer-sub">{sub}</p>}
          </div>
          <button type="button" className="ax-icon-btn" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="ax-drawer-body">{children}</div>
        {footer && <div className="ax-drawer-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="ax-pager">
      <span>
        {from}–{to} of {total.toLocaleString("en-US")}
      </span>
      <div className="ax-pager-btns">
        <button
          type="button"
          className="ax-icon-btn"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft />
        </button>
        <span className="ax-pager-num">
          {page} / {pages}
        </span>
        <button
          type="button"
          className="ax-icon-btn"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
