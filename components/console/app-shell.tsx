"use client"

/**
 * The frame around every console page: sidebar + topbar (with breadcrumbs) + content.
 * It is also the login guard: while GET /me is loading it shows the splash; when nobody is logged in it sends
 * the visitor to /login?next=<this page>. (The real protection is the API: every endpoint checks the cookie.)
 */

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { Splash } from "@/components/console/brand-mark"
import { CrumbProvider } from "@/components/console/breadcrumbs"
import { Sidebar } from "@/components/console/sidebar"
import { Topbar } from "@/components/console/topbar"
import { useAuth } from "@/lib/auth"

export function AppShell({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const router = useRouter()
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    if (status !== "anonymous") return
    // Keep the query too (/customers/view?id=…), so signing in returns to the same record.
    const here = window.location.pathname + window.location.search
    router.replace(`/login?next=${encodeURIComponent(here || "/dashboard")}`)
  }, [status, router])

  if (status !== "authenticated") return <Splash label={status === "loading" ? "Loading" : "Redirecting"} />

  return (
    <CrumbProvider>
      <div className="ax ax-shell">
        <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
        {navOpen && <div className="ax-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <div className="ax-main">
          <Topbar onMenu={() => setNavOpen(true)} />
          <main className="ax-content" id="main">
            {children}
          </main>
        </div>
      </div>
    </CrumbProvider>
  )
}
