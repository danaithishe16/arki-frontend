import type { ReactNode } from "react"

import { AppShell } from "@/components/console/app-shell"

/** Pages that need a login: wrapped in the sidebar/topbar shell, which also redirects to /login. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>
}
