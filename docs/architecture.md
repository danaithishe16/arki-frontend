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
| Auth | Backend sets httpOnly cookies; `middleware.ts` redirects unauthenticated users; menus from `GET /me/permissions` (see "Auth contract" below) |
| i18n | `next-intl`, English and Amharic |
| AI chat | Chat widget streaming from `POST /api/v1/ai/chat` (SSE) |
| CMS | Each CMS section type maps to one React component in `components/cms-blocks/` |

## Auth contract (backend identity module is live)

The backend's login, sessions, roles and permissions are built. The full rules are in the backend repo,
`docs/identity.md` (section 13, "Frontend integration checklist"). In short:

| Step | Frontend does |
| --- | --- |
| Every API call | `fetch(url, { credentials: "include" })`. Send `X-Client-Type: admin`, `portal` or `field` |
| Login | `POST /api/v1/public/auth/login {login, password, remember_device}` |
| After login | If `password_change_required`, show the change-password page (`POST /api/v1/me/security/password/change`). Otherwise go to `user.roles[0].redirect_url`, or the dashboard |
| Menus | Show or hide by `user.permissions` (keys like `arki.identity.user.read`). The API re-checks every call |
| On `401` | Call `POST /api/v1/public/auth/refresh` once, then retry. If that also returns `401`, go to login |
| Logout | `POST /api/v1/public/auth/logout` |
| Errors | Read `code` from `{code, message, details}`: `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED` (`details.locked_until`), `PERMISSION_DENIED`, `VALIDATION_ERROR` (`details.errors[].field`), and so on |

Tokens are httpOnly cookies, so JavaScript never reads or stores them.
- **Development:** the backend must run with `COOKIE_SECURE=false` and list `http://localhost:3000` in `CORS_ORIGINS`.
- **Production:** the API and the website should share a parent domain (for example `api.arki…` and `www.arki…`),
  because the cookies are `SameSite=Lax`.

The full API contract is in the backend repo: `docs/api.md`.

## Services contract (backend services module is live)

The service list on the website is still the hard-coded `SERVICES` array in `components/arki-site.tsx`. The
backend now serves the same content, so the switch is a data-source change, not a redesign:

| Website field (`SERVICES`) | API field (`GET /api/v1/public/services`) |
| --- | --- |
| `title` | `name.en` (`name.am` for Amharic) |
| `short` | `short_name` |
| `subtitle` | `summary` |
| `provides[]`, `benefits[]` | `provides[]`, `benefits[]` (each `{en, am}`) |
| `iconPaths` | stays in the frontend, looked up by `code` |
| `num` ("01") | position in the list (the API returns display order) |

Codes: `cleaning-disinfection`, `water-quality`, `consultancy`, `facility-management`.

- **Booking form renderer** (`components/forms/`): draw `form.fields` by `type` (`text`, `textarea`, `number`,
  `select`, `multiselect`, `checkbox`, `date`, `phone`, `email`) using `label`, `help`, `required`, `min`, `max`,
  `options`. Submit answers as `{key: value}` together with `form_version`. On `422 FORM_INVALID`, show each
  `details.errors[].message` under the field with the same `key`.
- **Prices:** `prices[].price_with_vat` is a decimal string in ETB. Format it; never do arithmetic with floats.

Full format and rules: backend `docs/services.md`.
