import { Suspense } from "react"

import { UserList } from "@/components/console/access/user-list"

export const metadata = { title: "Users · Arki Console" }

// useSearchParams() needs a Suspense boundary in a static export: the filters are read in the browser.
export default function UsersPage() {
  return (
    <Suspense>
      <UserList />
    </Suspense>
  )
}
