"use client"

/**
 * /website/messages — what visitors send with the website's contact form (POST /public/contact saves them).
 *
 * GET /cms/messages?status=&q=&page= and GET /cms/messages/counts (arki.cms.message.read);
 * PUT /cms/messages/{id} {status} and DELETE /cms/messages/{id} (arki.cms.message.update).
 * Opening a new message marks it read. Replies go out from your own email app (mailto:), so the answer comes
 * from a real person's address and stays in their mailbox.
 */

import { useCallback, useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Archive, Inbox, Mail, MailOpen, Phone, Reply, Search, Trash2 } from "lucide-react"

import { CMS_PERMS } from "@/components/console/website/media-library"
import { Drawer, Empty, PageHeader, Pagination, SkelRows } from "@/components/console/ui"
import { api, ApiError, type MessageCounts, type Page, type WebsiteMessage } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { formatPhone, timeAgo } from "@/lib/format"
import { useApi } from "@/lib/use-api"

const PAGE_SIZE = 20
const TABS = [
  ["new", "New"],
  ["read", "Read"],
  ["archived", "Archived"],
] as const

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("")
}

export function Messages() {
  const { can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const status = (params.get("status") ?? "new") as WebsiteMessage["status"]
  const q = params.get("q") ?? ""
  const page = Math.max(1, Number(params.get("page")) || 1)
  const openId = params.get("open")
  const canUpdate = can(CMS_PERMS.messagesUpdate)

  const setParams = useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "" || value === 1) next.delete(key)
        else next.set(key, String(value))
      }
      if ("status" in changes || "q" in changes) next.delete("page")
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router],
  )

  const [search, setSearch] = useState(q)
  useEffect(() => setSearch(q), [q])
  useEffect(() => {
    if (search.trim() === q) return
    const timer = setTimeout(() => setParams({ q: search.trim() || null }), 350)
    return () => clearTimeout(timer)
  }, [search, q, setParams])

  const list = useApi<Page<WebsiteMessage>>("/cms/messages", { status, q: q || null, page, page_size: PAGE_SIZE })
  const counts = useApi<MessageCounts>("/cms/messages/counts")
  // The open message is loaded on its own, so a link from the audit log works whatever tab is showing.
  const opened = useApi<WebsiteMessage>(openId ? `/cms/messages/${openId}` : null)
  const [error, setError] = useState<string | null>(null)

  const refresh = () => {
    list.reload()
    counts.reload()
    opened.reload()
  }

  async function setStatus(m: WebsiteMessage, next: WebsiteMessage["status"]) {
    setError(null)
    try {
      await api(`/cms/messages/${m.id}`, { method: "PUT", body: { status: next } })
      refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    }
  }

  async function remove(m: WebsiteMessage) {
    if (!window.confirm(`Delete the message from ${m.name}?`)) return
    try {
      await api(`/cms/messages/${m.id}`, { method: "DELETE" })
      setParams({ open: null })
      refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.")
    }
  }

  // Opening a new message marks it read (once), like an email inbox.
  const openMsg = opened.data
  useEffect(() => {
    if (openMsg && openMsg.status === "new" && canUpdate) void setStatus(openMsg, "read")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openMsg?.id])

  const items = list.data?.items ?? []

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Messages"
        sub="Questions and service requests sent with the contact form on the website."
      />

      {error && (
        <div className="ax-notice error" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      <section className="ax-card">
        <div className="ax-toolbar">
          <div className="ax-tabs" role="tablist" aria-label="Message status">
            {TABS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={status === value}
                className={status === value ? "on" : ""}
                onClick={() => setParams({ status: value === "new" ? null : value })}
              >
                {label}
                {counts.data && counts.data[value] > 0 && <span className="ax-tab-count">{counts.data[value]}</span>}
              </button>
            ))}
          </div>
          <div className="ax-toolbar-right">
            <div className="ax-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Name, email or words in the message"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search messages"
              />
            </div>
          </div>
        </div>

        {list.loading && !list.data ? (
          <SkelRows rows={6} h={30} />
        ) : list.error ? (
          <Empty title="Could not load messages" text={list.error.message} />
        ) : items.length === 0 ? (
          <Empty
            title={q ? "No messages match" : status === "new" ? "Inbox zero" : "Nothing here"}
            text={
              q
                ? "Try other words."
                : status === "new"
                  ? "New messages from the website contact form appear here."
                  : "Messages you move here are kept for reference."
            }
          />
        ) : (
          <ul className={"ax-inbox" + (list.loading ? " ax-dim" : "")}>
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className={m.status === "new" ? "unread" : ""}
                  onClick={() => setParams({ open: m.id })}
                >
                  <span className="ax-avatar sm">{initialsOf(m.name)}</span>
                  <span className="ax-inbox-body">
                    <span className="ax-inbox-top">
                      <strong>{m.name}</strong>
                      <time dateTime={m.created_at}>{timeAgo(m.created_at)}</time>
                    </span>
                    <span className="ax-inbox-subject">{m.subject || "(no subject)"}</span>
                    <span className="ax-inbox-preview">{m.message}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {list.data && list.data.total > PAGE_SIZE && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={(p) => setParams({ page: p })} />
        )}
      </section>

      <Drawer
        open={!!openId}
        onClose={() => setParams({ open: null })}
        title={openMsg?.subject || "Message"}
        sub={openMsg ? `${openMsg.name} · ${new Date(openMsg.created_at).toLocaleString("en-GB")}` : ""}
        footer={
          openMsg && (
            <>
              {canUpdate && (
                <button type="button" className="ax-btn ghost" onClick={() => remove(openMsg)}>
                  <Trash2 /> Delete
                </button>
              )}
              <a
                className="ax-btn"
                href={`mailto:${openMsg.email}?subject=${encodeURIComponent("Re: " + (openMsg.subject || "Your message to ARKI"))}`}
              >
                <Reply /> Reply by email
              </a>
            </>
          )
        }
      >
        {opened.loading && !openMsg ? (
          <SkelRows rows={4} h={22} />
        ) : opened.error ? (
          <Empty title="Message not found" text="It may have been deleted." />
        ) : (
          openMsg && (
            <>
              <div className="ax-msg-from">
                <span className="ax-avatar lg">{initialsOf(openMsg.name)}</span>
                <div>
                  <strong>{openMsg.name}</strong>
                  <a href={`mailto:${openMsg.email}`}>
                    <Mail /> {openMsg.email}
                  </a>
                  {openMsg.phone && (
                    <a href={`tel:${openMsg.phone.replace(/[^\d+]/g, "")}`}>
                      <Phone /> {formatPhone(openMsg.phone)}
                    </a>
                  )}
                </div>
              </div>
              <div className="ax-msg-text">{openMsg.message}</div>
              {openMsg.read_at && (
                <p className="ax-field-help">
                  Read {timeAgo(openMsg.read_at)}
                  {openMsg.read_by_name && ` by ${openMsg.read_by_name}`}
                </p>
              )}
              {canUpdate && (
                <div className="ax-msg-actions">
                  {openMsg.status !== "new" && (
                    <button type="button" className="ax-btn ghost sm" onClick={() => setStatus(openMsg, "new")}>
                      <Mail /> Mark as new
                    </button>
                  )}
                  {openMsg.status === "new" && (
                    <button type="button" className="ax-btn ghost sm" onClick={() => setStatus(openMsg, "read")}>
                      <MailOpen /> Mark as read
                    </button>
                  )}
                  {openMsg.status !== "archived" ? (
                    <button type="button" className="ax-btn ghost sm" onClick={() => setStatus(openMsg, "archived")}>
                      <Archive /> Archive
                    </button>
                  ) : (
                    <button type="button" className="ax-btn ghost sm" onClick={() => setStatus(openMsg, "read")}>
                      <Inbox /> Back to inbox
                    </button>
                  )}
                </div>
              )}
            </>
          )
        )}
      </Drawer>
    </>
  )
}
