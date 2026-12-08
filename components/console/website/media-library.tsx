"use client"

/**
 * /website/media — the website's photo library, and the picker the content editor opens for a photo field.
 *
 * GET /cms/media, POST /cms/media (multipart: file + alt), PUT /cms/media/{id} {alt}, DELETE /cms/media/{id}
 * — all arki.cms.page.update. The backend accepts PNG, JPEG and WebP up to 5 MB (it checks the file's bytes,
 * not its name) and refuses to delete a photo that a section still uses (409 MEDIA_IN_USE).
 */

import { useRef, useState, type DragEvent } from "react"
import { Check, Copy, ImagePlus, Loader2, Pencil, Trash2, UploadCloud } from "lucide-react"

import { Drawer, Empty, Field, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import { api, ApiError, type MediaItem, type Page } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { mediaUrl } from "@/lib/site-content"
import { useApi } from "@/lib/use-api"

export const CMS_PERMS = {
  edit: "arki.cms.page.update",
  publish: "arki.cms.content.publish",
  messagesRead: "arki.cms.message.read",
  messagesUpdate: "arki.cms.message.update",
}

const TYPES = ["image/png", "image/jpeg", "image/webp"]
const MAX_BYTES = 5_000_000

/** Photos that ship with the website (frontend public/ folder). They can be chosen but not deleted. */
export const SITE_IMAGES = [
  "/arki-hero.webp",
  "/arki-about-drop.webp",
  "/arki-about.webp",
  "/arki-gallery-1.webp",
  "/arki-gallery-2.webp",
  "/arki-gallery-3.webp",
]

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

/** Checks in the browser first (quick message), then uploads. The backend checks again. */
export async function uploadImage(file: File, alt = ""): Promise<MediaItem> {
  if (!TYPES.includes(file.type)) throw new ApiError(422, "MEDIA_TYPE", `${file.name}: only PNG, JPEG or WebP photos.`)
  if (file.size > MAX_BYTES) throw new ApiError(413, "MEDIA_TOO_LARGE", `${file.name} is larger than 5 MB.`)
  const form = new FormData()
  form.append("file", file)
  if (alt.trim()) form.append("alt", alt.trim())
  return api<MediaItem>("/cms/media", { method: "POST", body: form })
}

function explain(err: unknown): string {
  if (!(err instanceof ApiError)) return "Something went wrong."
  if (err.code === "MEDIA_IN_USE") {
    const sections = Array.isArray(err.details.sections) ? (err.details.sections as string[]).join(", ") : ""
    return `This photo is still used on the website${sections ? ` (${sections})` : ""}. Choose another photo there first.`
  }
  return err.message
}

/** Upload button + drop zone. Calls onDone with every photo that uploaded. */
function Uploader({ onDone, compact = false }: { onDone: (items: MediaItem[]) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)

  async function upload(files: FileList | File[]) {
    setBusy(true)
    setError(null)
    const done: MediaItem[] = []
    const problems: string[] = []
    for (const file of Array.from(files)) {
      try {
        done.push(await uploadImage(file))
      } catch (err) {
        problems.push(err instanceof ApiError ? err.message : `${file.name}: upload failed.`)
      }
    }
    setBusy(false)
    if (problems.length) setError(problems.join(" "))
    if (done.length) onDone(done)
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files.length) void upload(e.dataTransfer.files)
  }

  return (
    <div
      className={"ax-dropzone" + (over ? " over" : "") + (compact ? " compact" : "")}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <UploadCloud aria-hidden="true" />
      <div>
        <strong>{busy ? "Uploading…" : "Drop photos here"}</strong>
        <small>PNG, JPEG or WebP, up to 5 MB each. Wide photos (1600 px or more) look best.</small>
      </div>
      <button type="button" className="ax-btn sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="ax-spin" /> : <ImagePlus />} Choose files
      </button>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) void upload(e.target.files)
          e.target.value = ""
        }}
      />
      {error && (
        <p className="ax-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function MediaLibrary() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const media = useApi<Page<MediaItem>>("/cms/media", { page, page_size: 24, v: version })
  const [editing, setEditing] = useState<MediaItem | null>(null)
  const [alt, setAlt] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const canEdit = can(CMS_PERMS.edit)

  async function saveAlt() {
    if (!editing) return
    setBusy(true)
    try {
      await api(`/cms/media/${editing.id}`, { method: "PUT", body: { alt: alt.trim() || null } })
      setEditing(null)
      setNotice("Description saved.")
      setVersion((v) => v + 1)
    } catch (err) {
      setError(explain(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove(item: MediaItem) {
    if (!window.confirm(`Delete ${item.original_name}? It cannot be brought back.`)) return
    setError(null)
    setNotice(null)
    try {
      await api(`/cms/media/${item.id}`, { method: "DELETE" })
      setNotice("Photo deleted.")
      setVersion((v) => v + 1)
    } catch (err) {
      setError(explain(err))
    }
  }

  async function copy(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(mediaUrl(item.url))
      setCopied(item.id)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Photos"
        sub="Upload photos once, then choose them for any section of the website."
      />
      {notice && (
        <div className="ax-notice success" role="status" style={{ marginBottom: 18 }}>
          <Check />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}
      {canEdit && (
        <Uploader
          onDone={(items) => {
            setNotice(`${items.length} photo${items.length === 1 ? "" : "s"} uploaded.`)
            setPage(1)
            setVersion((v) => v + 1)
          }}
        />
      )}

      <section className="ax-card" style={{ marginTop: 20 }}>
        {media.loading && !media.data ? (
          <SkelRows rows={4} h={40} />
        ) : media.error ? (
          <Empty title="Could not load photos" text={media.error.message} />
        ) : !media.data?.items.length ? (
          <Empty title="No photos uploaded yet" text="The website uses its built-in photos until you add your own." />
        ) : (
          <div className="ax-media-grid">
            {media.data.items.map((item) => (
              <figure key={item.id} className="ax-media-card">
                <div className="ax-media-img">
                  <img src={mediaUrl(item.url)} alt={item.alt ?? ""} loading="lazy" />
                </div>
                <figcaption>
                  <strong title={item.original_name}>{item.original_name}</strong>
                  <small>
                    {formatBytes(item.size)} · {item.alt ? item.alt : <em>no description</em>}
                  </small>
                </figcaption>
                <div className="ax-media-tools">
                  <button type="button" onClick={() => copy(item)} title="Copy the link">
                    {copied === item.id ? <Check /> : <Copy />}
                  </button>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        title="Edit description"
                        onClick={() => {
                          setEditing(item)
                          setAlt(item.alt ?? "")
                        }}
                      >
                        <Pencil />
                      </button>
                      <button type="button" className="danger" title="Delete" onClick={() => remove(item)}>
                        <Trash2 />
                      </button>
                    </>
                  )}
                </div>
              </figure>
            ))}
          </div>
        )}
        {media.data && media.data.total > 24 && (
          <Pagination page={page} pageSize={24} total={media.data.total} onPage={setPage} />
        )}
      </section>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Photo description"
        sub={editing?.original_name}
        footer={
          <>
            <button type="button" className="ax-btn ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="button" className="ax-btn" onClick={saveAlt} disabled={busy}>
              {busy && <Loader2 className="ax-spin" />} Save
            </button>
          </>
        }
      >
        {editing && <img className="ax-media-preview" src={mediaUrl(editing.url)} alt="" />}
        <Field
          label="Description"
          htmlFor="media-alt"
          help="What the photo shows, in a few words. Screen readers read it aloud and search engines use it."
          wide
        >
          <input
            id="media-alt"
            className="ax-input plain"
            maxLength={300}
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
          />
        </Field>
      </Drawer>
    </>
  )
}

/** Drawer to choose a photo: the library (uploads) and the website's built-in photos. */
export function ImagePicker({
  open,
  current,
  onClose,
  onPick,
}: {
  open: boolean
  current: string
  onClose: () => void
  onPick: (url: string) => void
}) {
  const [version, setVersion] = useState(0)
  const media = useApi<Page<MediaItem>>(open ? "/cms/media" : null, { page_size: 60, v: version })

  return (
    <Drawer open={open} onClose={onClose} title="Choose a photo" sub="Click a photo to use it">
      <Uploader compact onDone={() => setVersion((v) => v + 1)} />
      <h3 className="ax-drawer-h3">Uploaded</h3>
      {media.loading && !media.data ? (
        <SkelRows rows={2} h={60} />
      ) : media.data?.items.length ? (
        <div className="ax-pick-grid">
          {media.data.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={"ax-pick" + (current === item.url ? " on" : "")}
              onClick={() => onPick(item.url)}
              title={item.alt ?? item.original_name}
            >
              <img src={mediaUrl(item.url)} alt={item.alt ?? ""} loading="lazy" />
            </button>
          ))}
        </div>
      ) : (
        <p className="ax-cell-sub">Nothing uploaded yet.</p>
      )}
      <h3 className="ax-drawer-h3">Built into the website</h3>
      <div className="ax-pick-grid">
        {SITE_IMAGES.map((src) => (
          <button
            key={src}
            type="button"
            className={"ax-pick" + (current === src ? " on" : "")}
            onClick={() => onPick(src)}
            title={src}
          >
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </Drawer>
  )
}
