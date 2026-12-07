import { Suspense } from "react"

import { ServiceList } from "@/components/console/services/service-list"

export const metadata = { title: "Services · Arki Console" }

// Filters are read from the URL with useSearchParams(), which needs a Suspense boundary in a static export.
export default function ServicesPage() {
  return (
    <Suspense>
      <ServiceList />
    </Suspense>
  )
}
