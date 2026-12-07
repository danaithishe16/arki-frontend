import { Suspense } from "react"

import { RequestDetail } from "@/components/console/requests/request-detail"

export const metadata = { title: "Service request · Arki Console" }

// One static page for every request: the id comes from ?id=… (a static export cannot build /requests/<id>).
export default function RequestViewPage() {
  return (
    <Suspense>
      <RequestDetail />
    </Suspense>
  )
}
