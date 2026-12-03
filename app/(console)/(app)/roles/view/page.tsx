import { Suspense } from "react"

import { RoleDetail } from "@/components/console/access/role-detail"

export const metadata = { title: "Role · Arki Console" }

// One static page for every role: the id comes from ?id=…
export default function RoleViewPage() {
  return (
    <Suspense>
      <RoleDetail />
    </Suspense>
  )
}
