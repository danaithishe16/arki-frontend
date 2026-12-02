# Frontend architecture

## Today: static marketing website

| Item | Value |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui |
| Build | `output: "export"` → static HTML/CSS/JS in `out/`, images unoptimised |
| Entry | `app/layout.tsx` (fonts Bricolage Grotesque + Manrope, metadata, Vercel Analytics) → `app/page.tsx` → `components/arki-site.tsx` |
| Styling | `components/arki-site.css` (scoped under `.arki-root`) + `app/globals.css` |
| Sections | `#top` hero · `#services` (service detail views from the `SERVICES` array) · `#about` · `#how` · `#gallery` · `#contact` |
| Assets | `public/` (logos, hero, gallery, service photos) |
| Contact form | Fields `name, email, phone, subject, message`; `formEndpoint` empty → `mailto:`; set → `POST` JSON to backend |
| Backend calls | None yet |

```mermaid
flowchart LR
  V[Visitor] --> S[Static site<br/>out/]
  S -- contact form, when formEndpoint is set --> API[arki-backend<br/>POST /api/v1/public/contact]
  S -- otherwise --> M[Visitor's email app]
```

## Target: website + portal + admin + field app (from the proposal)

```mermaid
flowchart TB
  subgraph Next.js app
    PUB["[locale]/(public)<br/>home, services, projects, news, about, contact, booking"]
    POR["[locale]/(portal)<br/>dashboard, requests, assets, documents, invoices, profile"]
    ADM["(admin)/admin<br/>users, roles, customers, requests, schedule, lab, finance, cms, settings, ai"]
    FLD["field/<br/>technician PWA, offline"]
    MW[middleware.ts<br/>route protection, locale]
    LIB[lib/api.ts<br/>OpenAPI-generated client]
  end
  PUB & POR & ADM & FLD --> LIB --> API[arki-backend /api/v1]
  MW --> POR & ADM & FLD
```

Planned folder layout once the portal work starts:

```
app/
  [locale]/(public)/      website pages rendered from CMS content (SSG/ISR)
  [locale]/(portal)/      customer portal
  (admin)/admin/          staff back office
  field/                  technician PWA
  api/revalidate/         CMS publish webhook (needs server rendering)
components/
  ui/  cms-blocks/  forms/ (dynamic form renderer)  charts/  chat-widget/
lib/
  api.ts  auth.ts  permissions.ts  i18n.ts
middleware.ts
messages/en.json, am.json
```

### Key decisions for that step

| Decision | Choice |
| --- | --- |
| Rendering | Move from static export to Next.js server (SSG/ISR for public pages, dynamic for portal/admin) |
| Data fetching | TanStack Query on the client; server components for public CMS pages |
| Forms | React Hook Form + Zod; service forms rendered from the backend's JSON form schema |
| Tables | TanStack Table |
| Auth | Backend sets httpOnly cookies; `middleware.ts` redirects unauthenticated users; menus from `GET /me/permissions` |
| i18n | `next-intl`, English and Amharic |
| AI chat | Chat widget streaming from `POST /api/v1/ai/chat` (SSE) |
| CMS | Each CMS section type maps to one React component in `components/cms-blocks/` |

The API contract is in the backend repo: `docs/api.md`.
