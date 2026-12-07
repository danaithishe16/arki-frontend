import { Suspense } from "react"

import { RequestList } from "@/components/console/requests/request-list"

export const metadata = { title: "Service requests · Arki Console" }

// Filters are read from the URL with useSearchParams(), which needs a Suspense boundary in a static export.
export default function RequestsPage() {
  return (
    <Suspense>
      <RequestList />
    </Suspense>
  )
}
