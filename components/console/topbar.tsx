"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, ExternalLink, LogOut, Menu, UserRound } from "lucide-react"

import { Breadcrumbs } from "@/components/console/breadcrumbs"
import { API_BASE } from "@/lib/api"
import { initials, useAuth } from "@/lib/auth"
import { fiscalYearName } from "@/lib/format"

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the user menu on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  async function signOut() {
    setOpen(false)
    await logout()
    router.replace("/login")
  }

  return (
    <header className="ax-topbar">
      <button className="ax-menu-btn" onClick={onMenu} aria-label="Open navigation">
        <Menu size={18} />
      </button>
      <Breadcrumbs />
      <div className="ax-topbar-right">
        <span className="ax-chip fy" title="Ethiopian fiscal year (8 July – 7 July)">
          <span className="ax-chip-dot" />
          {fiscalYearName()}
        </span>
        {user && (
          <div ref={menuRef} style={{ position: "relative" }}>
            <button
              className="ax-user-btn"
              onClick={() => setOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <span className="ax-avatar sm">{initials(user)}</span>
              <span className="ax-user-btn-name">{user.first_name}</span>
              <ChevronDown />
            </button>
            {open && (
              <div className="ax-menu" role="menu">
                <div className="ax-menu-head">
                  <strong>
                    {user.first_name} {user.last_name}
                  </strong>
                  <span>{user.email ?? user.phone}</span>
                </div>
                <button className="ax-menu-item" role="menuitem" disabled title="Coming soon">
                  <UserRound /> My profile
                </button>
                <a
                  className="ax-menu-item"
                  role="menuitem"
                  href={`${API_BASE}/docs`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink /> API documentation
                </a>
                <button className="ax-menu-item danger" role="menuitem" onClick={signOut}>
                  <LogOut /> Sign out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
