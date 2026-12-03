import { Suspense } from "react"

import { ContentEditor } from "@/components/console/website/content-editor"

export const metadata = { title: "Website content · Arki Console" }

export default function WebsiteContentPage() {
  return (
    <Suspense>
      <ContentEditor />
    </Suspense>
  )
}
