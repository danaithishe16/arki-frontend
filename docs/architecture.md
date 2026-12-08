# Frontend architecture

## Today: static website + staff console

| Item | Value |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui |
| Build | `output: "export"` → static HTML/CSS/JS in `out/`, images unoptimised |
| Entry | `app/layout.tsx` (fonts Bricolage Grotesque + Manrope, metadata, Vercel Analytics) → `app/page.tsx` → `components/arki-site.tsx` |
| Styling | `components/arki-site.css` (scoped under `.arki-root`) + `app/globals.css` |
| Sections | `#top` hero · `#services` (from `GET /public/services`, the `SERVICES` array as fallback) · `#about` · mission band · `#why` · `#how` · `#gallery` · `#contact` · `#footer` |
| Look | Hero: the CMS hero photo full width (default `public/arki-hero-wide.webp`, water from a tap into cupped hands), fading into the page colour on the right where the copy sits; logo colours (blue `#1195b2`, green `#56b947`, green top bar); big titles in the serif Cormorant Garamond (`--font-serif`, loaded in `app/layout.tsx`), section headings `.arki-h2` too. With the default photo, clear 3D water drops form on the edge of the hands (`HAND_DRIPS` in `arki-site.tsx`, fractions of the photo) and fall into the bucket inside the photo; they never leave the hero. A caption under the title changes every 5.2 s (tagline, then each service; `heroSlides`), the dots pick one. Light / dark mode: every themed colour is a CSS variable on `.arki-root` (`--page`, `--surface`, `--ink`, `--muted`, `--field`, `--line-rgb`, `--nav-bg`…), with dark values under `html[data-arki-theme="dark"]`. A small inline script in `app/page.tsx` sets that attribute before the first paint (saved choice in `localStorage` `arki-theme`, else the system setting), so the page never flashes the wrong theme; the sun / moon button in the nav (`.arki-theme-btn`) switches it, with a View Transitions cross-fade where the browser has it. The dark sections (why, footer, band, flip cards) stay dark in both. Services: expanding photo panels (`.arki-svc-panels`). The open panel (`svcActive`) grows wide and shows its photo in full colour, icon, title, summary, the first three `provides` and a "Learn more" button; the others are slim strips with the name written upwards. Hover or click opens one; a thin line on the open panel runs for 7 s and its `animationend` opens the next one (paused while the mouse is over the panels). On phones (≤ 820 px) the panels stack and only open on a tap. Service pages show a work photo per service code (`SERVICE_PHOTOS`). About: the three "About Our Company" cards (`ABOUT_CARDS`: mission, vision, values) on a deep teal band; front = work photo, inner frame, sheen, serif title; back = deep brand colour with the CMS text rising in. Mouse devices flip on hover, touch screens on tap, keyboard on Enter / Space (`role="button"`, `aria-pressed`). Under them "About Us" (`.arki-wave`): a light band in the site colours (white to pale aqua; the dark page colour in dark mode) with two faint drifting lights in the logo blue and green. Left: `about.image` in a tall arch (default `public/arki-about-drop.webp`; the old default `/arki-about.webp`, which may still be saved in the CMS, is shown as the drop too). With the drop photo, three soft rings spread from where the drop meets the water (the frame keeps the photo's 2:3 shape, so that point is always 50% / 52.5%). Right: the story and the checks as small cards. A parallax band (`public/arki-band.webp`) shows `about.mission` before `#why`. Gallery photos show their alt text on hover |
| Motion | Scroll reveal: an IntersectionObserver sets `data-shown` on `.reveal` elements and the CSS plays `arki-in` (rise + fade + un-blur), staggered by the inline `--i`. Hero: slow zoom on the photo, the drops (CSS only: `backdrop-filter` for the clear look, container units so they stay on the hands at any size). Services: soft aurora behind the section, a running underline under the title, panels grow and their text rises in. About Us: ripple rings on the drop photo, drifting lights behind. Parallax: elements with `data-parallax="<speed>"` move once per animation frame. With `prefers-reduced-motion` all of it is off (no drops, no caption timer, no panel auto-advance) |
| Assets | `public/` (logos, hero, gallery, service photos `arki-svc-*.webp`, band photo `arki-band.webp`) |
| Content | Every text, photo, list, contact detail and social link comes from the CMS (`GET /public/site-content`); `DEFAULT_CONTENT` in `lib/site-content.ts` fills any section never published |
| Contact form | Fields `name, email, phone, subject, message` + hidden honeypot `website` → `POST /public/contact`; saved to the console's Messages inbox; `429 TOO_MANY_MESSAGES` after 5 per address in 10 minutes |
| Booking form | On each service page (`components/site-booking.tsx`): name, phone, email + the service's booking-form questions from `GET /public/services` (`form`) + honeypot `website` → `POST /public/service-requests`; shows the request number. An unknown phone becomes a "lead" customer. `429 TOO_MANY_REQUESTS` after 5 bookings per address in 10 minutes. Only shown for services that came from the API (not the built-in fallback) |
| Backend calls | Website: site content, services, contact form, booking (all public). Console: see "Staff console" below |

```mermaid
flowchart LR
  V[Visitor] --> S[Static site<br/>out/]
  S -- on load --> C[GET /public/site-content<br/>GET /public/services]
  S -- contact form --> F[POST /public/contact]
  F --> I[Console: Messages inbox]
  E[Staff: Website content] -- save draft / publish --> C
```

**How website content reaches visitors.**
1. `app/page.tsx` (server component) fetches content and services at **build time** (3 s timeout; defaults if the
   API is down), so the exported HTML already has the text search engines read.
2. In the browser, `components/arki-site.tsx` fetches them again on load, so a change published in the console shows
   without a rebuild.
3. `/?preview=1` (opened from the console's Preview button) loads **drafts** with `GET /cms/preview` (staff cookie)
   and shows a "Preview" bar; the public never sees drafts.
4. Each section from the API is merged over `DEFAULT_CONTENT` (`mergeContent`), so a missing field never breaks the page.
5. Uploaded photos live on the API at `/media/<file>`; `mediaUrl()` adds the API origin. Built-in photos stay in `public/`.

## Staff console (sign-in, dashboard)

The first console screens live next to the website in the same static export. They are client components that
call the API from the browser with the httpOnly cookies.

| Route | File | What it shows |
| --- | --- | --- |
| `/login` | `app/(console)/login/page.tsx` → `components/console/login-screen.tsx` | Split screen: brand photo + sign-in form. Redirects to `?next=` (same-site paths only) or `/dashboard` |
| `/dashboard` | `app/(console)/(app)/dashboard/page.tsx` → `components/console/dashboard.tsx` | Greeting hero, 4 KPI cards, latest customers, service catalogue, quick actions, recent activity |
| `/customers` | `app/(console)/(app)/customers/page.tsx` → `components/console/customers/customer-list.tsx` | Status tabs, search, type filter, paged table, CSV export, "New customer" drawer (`?new=1`) |
| `/customers/view?id=<uuid>` | `app/(console)/(app)/customers/view/page.tsx` → `components/console/customers/customer-detail.tsx` | Overview, notes, contacts (add, edit, make primary, remove), sites (add) with their assets (add) |
| `/users` | `app/(console)/(app)/users/page.tsx` → `components/console/access/user-list.tsx` | Staff / Customers / All tabs, search, role and status filters, "New user" drawer (`?new=1`) |
| `/users/view?id=<uuid>` | `app/(console)/(app)/users/view/page.tsx` → `components/console/access/user-detail.tsx` | Details, roles (tick and save), recent activity, account actions (activate/deactivate, reset password, sign out everywhere, delete) |
| `/roles` | `app/(console)/(app)/roles/page.tsx` → `components/console/access/role-list.tsx` | Role cards with permission meter and people count, "New role" drawer |
| `/roles/view?id=<uuid>` | `app/(console)/(app)/roles/view/page.tsx` → `components/console/access/role-detail.tsx` | Permission editor (module → resource → action switches, save bar), people with the role, edit, delete |
| `/audit-log` | `app/(console)/(app)/audit-log/page.tsx` → `components/console/audit/audit-log.tsx` | Every recorded change grouped by day; filters (person, area, action, dates); drawer with before/after table and a link to the record |
| `/services` | `app/(console)/(app)/services/page.tsx` → `components/console/services/service-list.tsx` | Service catalogue: On the website / Hidden tabs, search, category filter, booking-form version, "New service" drawer (`?new=1`) |
| `/services/view?id=<uuid>&tab=` | `app/(console)/(app)/services/view/page.tsx` → `components/console/services/service-detail.tsx` | Overview (what the website shows, EN + Amharic), Prices (`price-list.tsx`), Booking form builder with live preview (`form-builder.tsx`); edit, show/hide on the website |
| `/requests` | `app/(console)/(app)/requests/page.tsx` → `components/console/requests/request-list.tsx` | Service requests: status tabs with counts, search (number, customer, phone), service and "assigned to" filters (`?mine=1`, `?assigned=none`), "New request" drawer (`?new=1&customer=<id>`) |
| `/requests/view?id=<uuid>` | `app/(console)/(app)/requests/view/page.tsx` → `components/console/requests/request-detail.tsx` | Answers with the labels of the form version used, staff notes, timeline + add note, handling (status, visit date, assign), customer and site; status and edit drawers (`request-edit.tsx`) |
| `/website?section=<key>` | `app/(console)/(app)/website/page.tsx` → `components/console/website/content-editor.tsx` | Section list with live/draft status; form per section; save draft, preview, publish, history (restore), discard |
| `/website/messages` | `app/(console)/(app)/website/messages/page.tsx` → `components/console/website/messages.tsx` | Contact-form inbox: New / Read / Archived, search, reply by email, archive, delete (`?open=<id>`) |
| `/website/media` | `app/(console)/(app)/website/media/page.tsx` → `components/console/website/media-library.tsx` | Photo library: drag-and-drop upload, description, copy link, delete (refused while a section uses it) |

```
app/(console)/layout.tsx        console.css + AuthProvider, noindex
app/(console)/(app)/layout.tsx  AppShell: auth guard, sidebar, topbar with breadcrumbs
components/console/
  app-shell.tsx   redirects anonymous users to /login?next=...
  sidebar.tsx     NAV filtered by user.permissions; items not built yet show "Soon"
  topbar.tsx      breadcrumbs, fiscal-year chip, user menu (sign out)
  breadcrumbs.tsx built from the URL; labels from nav.ts SEGMENT_LABELS
  nav.ts          one list drives the sidebar and the breadcrumbs (ready: true = page built)
  ui.tsx          shared blocks: PageHeader, Panel, Field, Drawer (portal to <body>), Pagination, Empty, Skel
  customers/      customer-list.tsx, customer-form.tsx (create/edit), customer-detail.tsx
  access/         user-list, user-form, user-detail, role-list, role-form, role-detail
  audit/          audit-log.tsx
  services/       service-list, service-form, service-detail, price-list, form-builder (+ FormPreview), localized (EN/Amharic inputs)
  requests/       request-list (+ StatusPill), request-form (new), request-detail, request-edit (status + edit drawers), answer-fields (form questions as inputs)
  website/        content-editor, field-editor (form from SECTIONS), media-library (+ ImagePicker), messages
  brand-mark.tsx  logo tile + splash
  console.css     design system, every class prefixed ax-
lib/api.ts        the only fetch wrapper: credentials, X-Client-Type, refresh-once on 401, ApiError
lib/auth.tsx      AuthProvider / useAuth(): status, user, login, logout, can(permission)
lib/use-api.ts    useApi(path, query) for one GET in a component; reload() after a save
lib/customers.ts  labels and permission keys for the customer screens, cleanBody() ("" → null)
lib/services.ts   service labels and permission keys, Birr/VAT helpers, price state, booking-form checks (formProblems, cleanForm)
lib/requests.ts   request statuses and allowed moves (NEXT_STATUS), labels, answerText(), cleanAnswers(), answerErrors()
lib/access.ts     identity permission keys, permission labels/grouping, password check, temporary passwords
lib/format.ts     greeting, fiscal year, dates, phone, audit action labels
lib/site-content.ts  website sections: types, DEFAULT_CONTENT, SECTIONS (editor fields), ICONS, mediaUrl()
```

| Dashboard block | API call | Permission |
| --- | --- | --- |
| Hero | `GET /me` (from `useAuth`) | none |
| Customers KPI + latest customers | `GET /customers` (`page_size=1` for counts by `status`) | `arki.customers.customer.read` |
| Active services KPI + catalogue | `GET /services?page_size=100` (active ones counted in the browser) | `arki.services.service.read` |
| Staff accounts | `GET /users?user_type=staff&page_size=1` | `arki.identity.user.read` |
| Recorded changes + recent activity | `GET /audit-logs` | `arki.identity.audit-log.read` |

A block whose permission is missing is not requested and not shown.

### Customer screens

| Action | API call | Permission |
| --- | --- | --- |
| List, search, filter | `GET /customers?q=&type=&status=&page=&page_size=20` | `arki.customers.customer.read` |
| Duplicate warning while typing (500 ms pause) | `POST /customers/check-duplicates` | `…customer.read` |
| Create | `POST /customers`; on `409 CUSTOMER_DUPLICATE` the matches are shown with "Create anyway" (`allow_duplicate: true`) | `…customer.create` |
| Edit | `PUT /customers/{id}` with only the changed fields | `…customer.update` |
| Export | `GET /customers/export` (same filters) → downloaded as a CSV file | `…customer.export` |
| Contacts | `GET/POST /customers/{id}/contacts`, `PUT/DELETE /customers/{id}/contacts/{contact_id}` | `…customer.update` to change |
| Sites | `GET/POST /customers/{id}/sites` | `…customer.update` to add |
| Assets | `GET/POST /sites/{id}/assets` (loaded when a site is opened) | `arki.customers.asset.update` to add |

Rules the screens follow:
- **Static export:** a page per customer cannot be pre-built, so the detail page reads `?id=` (`/customers/view?id=…`).
- **Filters live in the URL** (`?q=hotel&status=lead&page=2`), so Back, refresh and shared links keep the view.
- **Errors:** `422 VALIDATION_ERROR` → each `details.errors[].field` message under its input (`fieldErrors()` in `lib/api.ts`).
- **Session end:** a `401` that survives the refresh signs the user out locally; the guard sends them to
  `/login?next=<page with its query>`, and they come back to the same record after signing in.

### Users & roles screens

| Action | API call | Permission |
| --- | --- | --- |
| List users | `GET /users?q=&user_type=&is_active=&role_id=&page=&page_size=20` | `arki.identity.user.read` |
| Create user (temporary password shown once) | `POST /users` with `password` and `role_ids` | `…user.create` |
| Edit name, email, phone, language | `PUT /users/{id}` with only the changed fields | `…user.update` |
| Activate / deactivate | `POST /users/{id}/activate`, `POST /users/{id}/deactivate` | `…user.update` |
| Reset password | `POST /users/{id}/password/reset {new_password}` | `…user.update` |
| Sign out everywhere | `POST /users/{id}/sessions/revoke` | `arki.identity.session.revoke` |
| Delete | `DELETE /users/{id}` | `…user.delete` |
| Change a user's roles | `PUT /users/{id}/roles {role_ids}` | `arki.identity.role-permission.assign` |
| Recent activity | `GET /audit-logs?actor_id=` | `arki.identity.audit-log.read` |
| List / create / edit / delete roles | `GET/POST /roles`, `PUT/DELETE /roles/{id}` | `arki.identity.role.{read,create,update,delete}` |
| Permission catalogue | `GET /permissions` | `…role.read` |
| Save a role's permissions | `POST /roles/{id}/permissions/assign {keys}` then `…/remove {keys}` | `…role-permission.assign` |

Rules the screens follow:
- **The backend decides.** The screens hide what the user cannot do, but every rule is enforced by the API too.
- **No privilege escalation:** a permission the signed-in user does not hold is shown locked (cannot be ticked);
  `403 PRIVILEGE_ESCALATION` is explained in plain words if it still happens.
- **System roles** (Super Admin, Customer): name and permissions are read-only; they cannot be deleted. A role
  with people in it cannot be deleted either (`409 ROLE_IN_USE`).
- **Yourself:** you cannot deactivate or delete your own account (`409 CANNOT_CHANGE_SELF`); the last super admin
  is protected (`409 LAST_SUPER_ADMIN`).
- **Temporary passwords** are generated in the browser (`crypto.getRandomValues`), shown once, never stored; the
  person must choose their own at the next sign-in (`must_change_password`).
- **Phone numbers** are sent without spaces (`0911 22 33 44` → `0911223344`) to match the API pattern.

### Audit log and website screens

| Action | API call | Permission |
| --- | --- | --- |
| Audit log list | `GET /audit-logs?actor_id=&entity=&action=&date_from=&date_to=&page=` | `arki.identity.audit-log.read` |
| Audit filter choices | `GET /audit-logs/filters` → `{entities, actions}` | `…audit-log.read` |
| Sections (draft + published) | `GET /cms/sections` | `arki.cms.page.update` |
| Save draft | `PUT /cms/sections/{key} {content}` (`422` errors shown under each field) | `…page.update` |
| Publish / discard draft | `POST /cms/sections/{key}/publish`, `POST …/discard` | `arki.cms.content.publish` / `…page.update` |
| History / restore | `GET /cms/sections/{key}/versions`, `POST …/versions/{n}/restore` (into the draft) | `…page.update` |
| Preview drafts | `GET /cms/preview` (used by `/?preview=1`) | `…page.update` |
| Photos | `GET/POST /cms/media` (multipart `file`, `alt`), `PUT/DELETE /cms/media/{id}` (`409 MEDIA_IN_USE`) | `…page.update` |
| Messages | `GET /cms/messages?status=&q=`, `GET /cms/messages/counts`, `GET/PUT/DELETE /cms/messages/{id}` | `arki.cms.message.read` / `…message.update` |

### Service screens

| Action | API call | Permission |
| --- | --- | --- |
| List, search, filter | `GET /services?q=&category=&is_active=&page=` | `arki.services.service.read` |
| Create (code chosen once, suggested from the short name) | `POST /services` (`409 SERVICE_CODE_EXISTS` under the code) | `…service.create` |
| Edit, show / hide on the website | `PUT /services/{id}`, `POST /services/{id}/activate`, `…/deactivate` | `…service.update` |
| Prices: list, add, edit, switch off | `GET/POST /services/{id}/price-items`, `PUT/DELETE …/{price_id}` | `arki.services.price-list.update` to change |
| Change a price from a date | `PUT` old line `{valid_to: day before}`, then `POST` the new line — earlier invoices keep their price | `…price-list.update` |
| Booking form: current, history, save | `GET /services/{id}/form-schema` (404 = none), `GET …/versions`, `PUT …/form-schema {fields}` (always a new version) | `arki.services.form-schema.update` to save |

Rules the screens follow:
- **Two languages:** every text the website shows has English (required) and Amharic (optional); empty Amharic is sent as `null`.
- **The booking form is checked twice:** `formProblems()` in `lib/services.ts` repeats the backend rules (answer
  names `snake_case` and unique, choices for "Choose one/several", min ≤ max) so mistakes show before saving; the
  backend checks again and checks every customer's answers against the saved version.
- **Money** is a string in Birr (`"2500.00"`); "Customer pays" in the price drawer is a preview, the backend
  stores `price_with_vat`.

### Service request screens

| Action | API call | Permission |
| --- | --- | --- |
| List, filter, counts on the tabs | `GET /service-requests?q=&status=&service_id=&assigned_to=&mine=&page=`, `GET /service-requests/counts?mine=` | `arki.requests.service-request.read` |
| New request (customer → site → service → answers) | `GET /customers?q=`, `GET /customers/{id}/sites`, `GET /services?is_active=true`, `GET /services/{id}/form-schema`, then `POST /service-requests` | `…service-request.create` |
| Details and timeline | `GET /service-requests/{id}` (includes the form version used), `GET …/{id}/timeline` | `…read` |
| Schedule, change date, mark done, cancel (reason required), reopen, unschedule | `POST …/{id}/status {status, note, scheduled_date}` (`409 INVALID_STATUS_CHANGE`) | `…update` |
| Edit site, priority, preferred date, notes, answers | `PUT …/{id}` (`409 REQUEST_CLOSED` once completed or cancelled) | `…update` |
| Add a note | `POST …/{id}/notes {note}` | `…update` |
| Assign to one staff member (or nobody) | `GET /service-requests/assignees`, `POST …/{id}/assign {user_id}` | `…service-request.assign` |

Rules the screens follow:
- **Status moves** come from `NEXT_STATUS` in `lib/requests.ts` (same table as backend `docs/requests.md`): new →
  scheduled / cancelled; scheduled → new date / completed / new / cancelled; cancelled → new; completed is final.
- **Answers** are shown and edited with the questions of the form version the request was made with, so a later
  form change does not break old requests. A `422 FORM_INVALID` puts each message under its question.
- **Dates without time** (`requested_date`, `scheduled_date`) are read as calendar days (`dayText()`), never via UTC.

**API address:** `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`). It is a public URL, not a secret.

**Design:** colours taken exactly from `public/arki-logo.png` — navy `#0c2a41` (the "Arki" text), blue
`#0b89c6` (the drop), green `#65a721` (the leaf), grey `#73817f` (the gear); white page background (like the
website); content uses the full width; accent gradient blue → green; Bricolage Grotesque for headings, Manrope for text. The
sidebar becomes a drawer below 960 px.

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
