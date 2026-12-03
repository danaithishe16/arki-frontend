"use client"

/**
 * Breadcrumbs built from the URL: /customers/CUS-2026-00001/sites → Home › Customers › CUS-2026-00001 › Sites.
 * Labels come from nav.ts (SEGMENT_LABELS). A page names the last crumb itself with useCrumb("Skylight Hotel")
 * (for example a customer name instead of "View"). The last crumb is not a link and has aria-current="page".
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, Home } from "lucide-react"

import { SEGMENT_LABELS } from "@/components/console/nav"

const CrumbContext = createContext<{ label: string | null; setLabel: (label: string | null) => void }>({
  label: null,
  setLabel: () => {},
})

/** Wraps the console (AppShell) so a page and the topbar can share the last crumb's label. */
export function CrumbProvider({ children }: { children: ReactNode }) {
  const [label, setLabel] = useState<string | null>(null)
  return <CrumbContext.Provider value={{ label, setLabel }}>{children}</CrumbContext.Provider>
}

/** Call in a page to replace the last crumb's label; it is cleared when the page closes. */
export function useCrumb(label: string | null | undefined) {
  const { setLabel } = useContext(CrumbContext)
  useEffect(() => {
    setLabel(label ?? null)
    return () => setLabel(null)
  }, [label, setLabel])
}

function titleCase(segment: string): string {
  return segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export function Breadcrumbs() {
  const { label: current } = useContext(CrumbContext)
  const pathname = usePathname() ?? "/dashboard"
  const segments = pathname.split("/").filter(Boolean)

  const crumbs = segments.map((segment, i) => ({
    href: "/" + segments.slice(0, i + 1).join("/"),
    label: SEGMENT_LABELS[segment] ?? titleCase(decodeURIComponent(segment)),
  }))
  if (current && crumbs.length) crumbs[crumbs.length - 1].label = current

  return (
    <nav className="ax-crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/dashboard" aria-label="Home">
            <Home />
          </Link>
        </li>
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={crumb.href}>
              <ChevronRight className="sep" aria-hidden="true" />
              {last ? <span aria-current="page">{crumb.label}</span> : <Link href={crumb.href}>{crumb.label}</Link>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
