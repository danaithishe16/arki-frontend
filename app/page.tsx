import ArkiSite, { type SiteInitial } from "@/components/arki-site"
import { API_BASE } from "@/lib/api"

/**
 * The home page is pre-built (static export). At build time it asks the API for the published website
 * content and the service catalogue, so the HTML search engines read already has the latest text. If the API
 * is not reachable during the build, the page falls back to the built-in text; the browser refreshes the
 * content either way (components/arki-site.tsx), so a publish shows without a rebuild.
 */
async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(API_BASE + path, { signal: AbortSignal.timeout(3000), cache: "no-store" })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

export default async function Home() {
  const [content, services] = await Promise.all([
    getJson<{ sections: Record<string, unknown> }>("/public/site-content"),
    getJson<SiteInitial["services"]>("/public/services"),
  ])
  return <ArkiSite initial={{ content: content?.sections ?? null, services }} />
}
