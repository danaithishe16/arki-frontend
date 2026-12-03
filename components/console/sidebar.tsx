"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Globe } from "lucide-react"

import { BrandMark } from "@/components/console/brand-mark"
import { NAV } from "@/components/console/nav"
import { initials, useAuth } from "@/lib/auth"

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname() ?? ""
  const { user, can } = useAuth()
  // The most specific item wins: on /website/messages only "Messages" is active, not "Website content" too.
  const activeHref = NAV.flatMap((g) => g.items)
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0]

  return (
    <aside className={"ax-sidebar" + (open ? " open" : "")} aria-label="Main navigation">
      <Link href="/dashboard" className="ax-brand" onClick={onNavigate}>
        <BrandMark />
      </Link>

      {NAV.map((group) => {
        const items = group.items.filter((item) => !item.permission || can(item.permission))
        if (!items.length) return null
        return (
          <div key={group.label}>
            <div className="ax-nav-label">{group.label}</div>
            <nav className="ax-nav">
              {items.map((item) => {
                const Icon = item.icon
                const active = item.href === activeHref
                if (!item.ready) {
                  return (
                    <span key={item.href} className="ax-nav-item disabled" aria-disabled="true">
                      <Icon aria-hidden="true" />
                      {item.label}
                      <span className="ax-soon">Soon</span>
                    </span>
                  )
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={"ax-nav-item" + (active ? " active" : "")}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    <Icon aria-hidden="true" />
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>
        )
      })}

      <div className="ax-sidebar-foot">
        <Link href="/" className="ax-site-link">
          <Globe aria-hidden="true" />
          View public website
        </Link>
        {user && (
          <div className="ax-sidebar-user">
            <span className="ax-avatar">{initials(user)}</span>
            <div style={{ minWidth: 0 }}>
              <div className="ax-sidebar-user-name">
                {user.first_name} {user.last_name}
              </div>
              <div className="ax-sidebar-user-role">{user.roles[0]?.name ?? "Staff"}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
