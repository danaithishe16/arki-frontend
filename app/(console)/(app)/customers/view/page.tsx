import { Suspense } from "react"

import { CustomerDetail } from "@/components/console/customers/customer-detail"

export const metadata = { title: "Customer · Arki Console" }

// One static page for every customer: the id comes from ?id=… (a static export cannot build /customers/<id>).
export default function CustomerViewPage() {
  return (
    <Suspense>
      <CustomerDetail />
    </Suspense>
  )
}
