import { Suspense } from "react"

import { UserDetail } from "@/components/console/access/user-detail"

export const metadata = { title: "User · Arki Console" }

// One static page for every account: the id comes from ?id=… (a static export cannot build /users/<id>).
export default function UserViewPage() {
  return (
    <Suspense>
      <UserDetail />
    </Suspense>
  )
}
