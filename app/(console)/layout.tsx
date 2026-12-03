import type { Metadata } from "next"
import type { ReactNode } from "react"

import "@/components/console/console.css"
import { AuthProvider } from "@/lib/auth"

export const metadata: Metadata = {
  title: "Arki Console",
  description: "Arki Environmental Services operations console",
  robots: { index: false, follow: false },
}

/** Everything under (console): the login page and the logged-in app. Shares who-is-logged-in state. */
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}
