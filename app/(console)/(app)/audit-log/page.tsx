import { Suspense } from "react"

import { AuditLogScreen } from "@/components/console/audit/audit-log"

export const metadata = { title: "Audit log · Arki Console" }

export default function AuditLogPage() {
  return (
    <Suspense>
      <AuditLogScreen />
    </Suspense>
  )
}
