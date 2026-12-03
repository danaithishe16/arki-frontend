import { Suspense } from "react"

import { Messages } from "@/components/console/website/messages"

export const metadata = { title: "Messages · Arki Console" }

export default function WebsiteMessagesPage() {
  return (
    <Suspense>
      <Messages />
    </Suspense>
  )
}
