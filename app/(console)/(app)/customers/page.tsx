import { Suspense } from "react"

import { CustomerList } from "@/components/console/customers/customer-list"

export const metadata = { title: "Customers · Arki Console" }

// useSearchParams() needs a Suspense boundary in a static export: the filters are read in the browser.
export default function CustomersPage() {
  return (
    <Suspense>
      <CustomerList />
    </Suspense>
  )
}
