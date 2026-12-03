"use client"

/**
 * /website?section=<key> — edit the public website's text and photos.
 *
 * Workflow: edit → Save draft (PUT /cms/sections/{key}) → Preview (the website at /?preview=1 shows drafts to
 * signed-in editors) → Publish (POST /cms/sections/{key}/publish, needs arki.cms.content.publish). Visitors only
 * ever see published content. Every publish is kept as a version that can be restored as a draft.
 *
 * A section nobody has saved yet starts from the website's original text (DEFAULT_CONTENT), so the first edit
 * is a small change, not a blank form.
 */

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, ExternalLink, Eye, History, Loader2, RotateCcw, Send, Undo2 } from "lucide-react"

import { useCrumb } from "@/components/console/breadcrumbs"
import { FieldsEditor } from "@/components/console/website/field-editor"
import { CMS_PERMS } from "@/components/console/website/media-library"
import { Drawer, Empty, PageHeader, SkelRows } from "@/components/console/ui"
import { api, ApiError, fieldErrors, type CmsSection, type CmsVersion } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { timeAgo } from "@/lib/format"
import { DEFAULT_CONTENT, SECTIONS, type SectionKey } from "@/lib/site-content"
import { useApi } from "@/lib/use-api"

type Values = Record<string, unknown>

const json = (v: unknown) => JSON.stringify(v)

/** Status of one section, for the list on the left. */
function stateOf(row: CmsSection | undefined): { label: string; tone: "live" | "draft" | "default" } {
  if (!row) return { label: "Original text", tone: "default" }
  if (row.has_draft_changes) return { label: row.version ? "Unpublished changes" : "Draft, not live", tone: "draft" }
  return { label: `Live · v${row.version}`, tone: "live" }
}

/** Backend errors arrive as "content.items.0.title" (or "body.content…"): keep the part after "content.". */
function contentErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [field, message] of Object.entries(fieldErrors(err)))
    out[field.replace(/^content\.?/, "") || "_form"] = message
  return out
}

export function ContentEditor() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const key = (SECTIONS.find((s) => s.key === params.get("section"))?.key ?? "hero") as SectionKey
  const meta = SECTIONS.find((s) => s.key === key)!

  const sections = useApi<CmsSection[]>("/cms/sections")
  const rows = useMemo(() => new Map((sections.data ?? []).map((r) => [r.key, r])), [sections.data])
  const row = rows.get(key)
  useCrumb(meta.label)

  // What the form starts from: the saved draft, else the original text. Defaults fill fields the draft lacks.
  const baseline = useMemo<Values>(
    () => ({ ...(DEFAULT_CONTENT[key] as unknown as Values), ...(row?.draft ?? {}) }),
    [key, row],
  )
  const [value, setValue] = useState<Values>(baseline)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  // A new section (or fresh data from the server) resets the form.
  useEffect(() => {
    setValue(baseline)
    setErrors({})
  }, [baseline])

  const dirty = json(value) !== json(baseline)
  const canEdit = can(CMS_PERMS.edit)
  const canPublish = can(CMS_PERMS.publish)

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function choose(next: SectionKey) {
    if (next === key) return
    if (dirty && !window.confirm("You have unsaved changes in this section. Leave without saving?")) return
    setError(null)
    setNotice(null)
    router.replace(`${pathname}?section=${next}`, { scroll: false })
  }

  async function act(name: string, run: () => Promise<unknown>, done: string) {
    setBusy(name)
    setError(null)
    setNotice(null)
    try {
      await run()
      setNotice(done)
      sections.reload()
      return true
    } catch (err) {
      const fields = contentErrors(err)
      setErrors(fields)
      setError(
        Object.keys(fields).length
          ? "Some fields need attention — see the messages in red."
          : err instanceof ApiError && err.code === "NOTHING_TO_PUBLISH"
            ? "Nothing new to publish: the website already shows this version."
            : err instanceof ApiError
              ? err.message
              : "Something went wrong.",
      )
      return false
    } finally {
      setBusy(null)
    }
  }

  const save = () =>
    act(
      "save",
      () => api(`/cms/sections/${key}`, { method: "PUT", body: { content: value } }),
      "Draft saved. It is not on the website yet.",
    )

  async function saveAndPublish() {
    const ok = !dirty || (await save())
    if (!ok) return
    await act(
      "publish",
      () => api(`/cms/sections/${key}/publish`, { method: "POST" }),
      "Published. Visitors see it within a minute.",
    )
  }

  async function discard() {
    const msg = row?.version
      ? "Throw away the draft and go back to what the website shows now?"
      : "Throw away the draft and go back to the original text?"
    if (!window.confirm(msg)) return
    await act("discard", () => api(`/cms/sections/${key}/discard`, { method: "POST" }), "Draft discarded.")
  }

  const state = stateOf(row)
  const hasDraft = !!row?.has_draft_changes

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Website content"
        sub="Change the text and photos of the public website. Save a draft, preview it, then publish."
        actions={
          <Link className="ax-btn ghost" href="/" target="_blank">
            <ExternalLink /> Open website
          </Link>
        }
      />

      <div className="ax-cms">
        <nav className="ax-cms-nav ax-card" aria-label="Website sections">
          {SECTIONS.map((s) => {
            const st = stateOf(rows.get(s.key))
            return (
              <button
                key={s.key}
                type="button"
                className={s.key === key ? "on" : ""}
                aria-current={s.key === key ? "page" : undefined}
                onClick={() => choose(s.key)}
              >
                <span className={"ax-dot " + st.tone} aria-hidden="true" />
                <span>
                  <strong>{s.label}</strong>
                  <small>{sections.data ? st.label : "…"}</small>
                </span>
              </button>
            )
          })}
        </nav>

        <section className="ax-card ax-cms-main">
          <header className="ax-cms-head">
            <div>
              <h2>{meta.label}</h2>
              <p>{meta.description}</p>
              <span className={"ax-state " + state.tone}>
                {state.label}
                {row?.published_at &&
                  ` · published ${timeAgo(row.published_at)}${row.published_by_name ? ` by ${row.published_by_name}` : ""}`}
                {hasDraft && row?.updated_at && ` · draft saved ${timeAgo(row.updated_at)}`}
              </span>
            </div>
            <div className="ax-cms-actions">
              <a
                className={"ax-btn ghost sm" + (hasDraft && !dirty ? "" : " disabled")}
                href={`/?preview=1#${meta.anchor}`}
                target="_blank"
                rel="noopener"
                aria-disabled={!hasDraft || dirty}
                title={
                  dirty ? "Save the draft first" : hasDraft ? "See the draft on the website" : "No draft to preview"
                }
                onClick={(e) => {
                  if (!hasDraft || dirty) e.preventDefault()
                }}
              >
                <Eye /> Preview
              </a>
              {!!row?.version && (
                <button type="button" className="ax-btn ghost sm" onClick={() => setHistoryOpen(true)}>
                  <History /> History
                </button>
              )}
              {hasDraft && canEdit && (
                <button type="button" className="ax-btn ghost sm" onClick={discard} disabled={!!busy}>
                  <Undo2 /> Discard draft
                </button>
              )}
              {canPublish && (
                <button
                  type="button"
                  className="ax-btn sm"
                  onClick={saveAndPublish}
                  disabled={!!busy || (!dirty && !hasDraft)}
                  title={!dirty && !hasDraft ? "Nothing new to publish" : undefined}
                >
                  {busy === "publish" ? <Loader2 className="ax-spin" /> : <Send />}{" "}
                  {dirty ? "Save & publish" : "Publish"}
                </button>
              )}
            </div>
          </header>

          {notice && (
            <div className="ax-notice success" role="status">
              <CheckCircle2 />
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <div className="ax-notice error" role="alert">
              <span>{error}</span>
            </div>
          )}
          {!canPublish && canEdit && (
            <div className="ax-notice info" role="note">
              <span>You can save drafts. Someone with the publish permission puts them on the website.</span>
            </div>
          )}

          {sections.loading && !sections.data ? (
            <SkelRows rows={6} h={36} />
          ) : sections.error ? (
            <Empty title="Could not load the website content" text={sections.error.message} />
          ) : (
            <FieldsEditor
              fields={meta.fields}
              value={value}
              onChange={(next) => {
                setValue(next)
                setNotice(null)
              }}
              errors={errors}
              disabled={!canEdit}
            />
          )}
        </section>
      </div>

      {dirty && canEdit && (
        <div className="ax-savebar" role="region" aria-label="Unsaved changes">
          <span>
            <b>Unsaved changes</b> in {meta.label}
          </span>
          <div className="ax-inline">
            <button type="button" className="ax-btn ghost sm" onClick={() => setValue(baseline)} disabled={!!busy}>
              <RotateCcw /> Undo
            </button>
            <button type="button" className="ax-btn sm" onClick={save} disabled={!!busy}>
              {busy === "save" && <Loader2 className="ax-spin" />} Save draft
            </button>
          </div>
        </div>
      )}

      <HistoryDrawer
        open={historyOpen}
        sectionKey={key}
        current={row?.version ?? 0}
        canRestore={canEdit}
        onClose={() => setHistoryOpen(false)}
        onRestored={(v) => {
          setHistoryOpen(false)
          setNotice(`Version ${v} is now the draft. Preview it, then publish to bring it back.`)
          sections.reload()
        }}
      />
    </>
  )
}

function HistoryDrawer({
  open,
  sectionKey,
  current,
  canRestore,
  onClose,
  onRestored,
}: {
  open: boolean
  sectionKey: string
  current: number
  canRestore: boolean
  onClose: () => void
  onRestored: (version: number) => void
}) {
  const versions = useApi<CmsVersion[]>(open ? `/cms/sections/${sectionKey}/versions` : null)
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function restore(v: number) {
    setBusy(v)
    setError(null)
    try {
      await api(`/cms/sections/${sectionKey}/versions/${v}/restore`, { method: "POST" })
      onRestored(v)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <Drawer open={open} onClose={onClose} title="Published versions" sub="Restoring makes a version the draft again">
      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 14 }}>
          <span>{error}</span>
        </div>
      )}
      {versions.loading && !versions.data ? (
        <SkelRows rows={4} h={40} />
      ) : versions.data?.length ? (
        <ol className="ax-versions">
          {versions.data.map((v) => (
            <li key={v.version}>
              <span className="ax-version-num">v{v.version}</span>
              <span>
                <strong>
                  {new Date(v.published_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                  {v.version === current && <span className="ax-badge active">live</span>}
                </strong>
                <small>{v.published_by_name ? `by ${v.published_by_name}` : "by unknown"}</small>
              </span>
              {canRestore && v.version !== current && (
                <button
                  type="button"
                  className="ax-btn ghost sm"
                  onClick={() => restore(v.version)}
                  disabled={busy !== null}
                >
                  {busy === v.version ? <Loader2 className="ax-spin" /> : <RotateCcw />} Restore
                </button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <Empty title="No versions yet" text="Versions are kept each time this section is published." />
      )}
    </Drawer>
  )
}
