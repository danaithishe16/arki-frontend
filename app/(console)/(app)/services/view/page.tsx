import { Suspense } from "react"

import { ServiceDetail } from "@/components/console/services/service-detail"

export const metadata = { title: "Service · Arki Console" }

// One static page for every service: the id comes from ?id=… (a static export cannot build /services/<id>).
export default function ServiceViewPage() {
  return (
    <Suspense>
      <ServiceDetail />
    </Suspense>
  )
}
