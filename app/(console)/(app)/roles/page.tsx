import { Suspense } from "react"

import { RoleList } from "@/components/console/access/role-list"

export const metadata = { title: "Roles & permissions · Arki Console" }

export default function RolesPage() {
  return (
    <Suspense>
      <RoleList />
    </Suspense>
  )
}
