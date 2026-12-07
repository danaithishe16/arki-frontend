# CLAUDE.md — Arki frontend (Next.js)

Rules for Claude (and humans) working in this repository. Read this first, then `docs/architecture.md`.

## What this is

The public website of Arki Environmental Services PLC, built with Next.js 16 (App Router), React 19,
TypeScript and Tailwind 4, exported as static HTML (`output: "export"`). The API is a separate repo
(`arki-backend`, FastAPI); this repo only presents data and calls that API over HTTP.

Today the whole site is one page: `app/page.tsx` → `components/arki-site.tsx` (+ `arki-site.css`), with
sections `#top` (hero), `#services`, `#about`, mission band, `#why`, `#how`, `#gallery`, `#contact`. The look and motion
(photos, reveal, parallax, reduced motion) are described in `docs/architecture.md`.

The staff console has started under `app/(console)/`: `/login` and `/dashboard` (see `docs/architecture.md`,
"Staff console"). Console components are in `components/console/`, styled only by `console.css` (classes
prefixed `ax-`); API calls go through `lib/api.ts`. New console pages: add the route under
`app/(console)/(app)/`, set `ready: true` on its item in `components/console/nav.ts`, and build the page from
`components/console/ui.tsx` (PageHeader, Panel, Field, Drawer, Pagination). The static export cannot pre-build
`/x/<id>` pages: use `/x/view?id=<id>` and read it with `useSearchParams()` inside `<Suspense>` (see customers, users, roles). Identity permission keys and labels: `lib/access.ts`. Service labels, permission keys and booking-form checks: `lib/services.ts` (keep its patterns equal to `app/modules/services/forms.py`). Request statuses, allowed moves and answer helpers: `lib/requests.ts` (keep `NEXT_STATUS` equal to the backend rules in `docs/requests.md`).

## Hard rules

1. **The website stays as it is** unless a change is asked for. Do not restyle, reorder sections or rewrite
   copy on your own initiative.
2. **No business logic here.** Pricing, permissions, validation that matters, notifications and AI calls belong
   to the backend. The frontend calls `/api/v1/...` and renders the result.
3. **Never trust the UI for security.** Hide menus/buttons with `GET /api/v1/me/permissions`, but the API
   re-checks every call. Never put secrets or API keys in frontend code or `NEXT_PUBLIC_*` variables.
4. **Auth tokens live in httpOnly cookies** (`arkiAccessToken`, `arkiRefreshToken`) set by the backend.
   Do not store tokens in `localStorage`.
5. **API calls go through one client** (`lib/api.ts`, generated from the backend OpenAPI spec when the portal
   is built). No scattered `fetch` URLs.
6. **Static export constraint:** while `output: "export"` is on, no server actions, no `app/api` routes and no
   runtime server features. Switching to server rendering (for the portal/admin) is a deliberate decision —
   update `docs/architecture.md` when it happens.
7. **Bilingual:** user-facing text must be ready for English and Amharic (`lib/translations.ts` today,
   `next-intl` when the portal is built).
8. **Accessibility and performance:** WCAG 2.1 AA, images in `public/` as WebP where possible with `alt` text,
   LCP < 2.5 s on 4G.
9. **Keep docs in sync:** a new page, route group or API integration updates `docs/architecture.md`.

## Conventions

- TypeScript strict; components in PascalCase files under `components/`; shadcn/ui primitives in `components/ui/`.
- Path alias `@/` = repo root.
- Website text and photos: edited in the console (Website content), served by `GET /public/site-content`. To add a
  field, change three places together: the backend schema (`app/modules/cms/content.py`), the section type and
  `DEFAULT_CONTENT` / `SECTIONS` in `lib/site-content.ts`, and where `components/arki-site.tsx` shows it.
- Contact form: posts to `${NEXT_PUBLIC_API_URL}/public/contact` (body: `name, email, phone, subject, message` +
  empty honeypot `website`); messages land in the console's Messages inbox.
- Console colours are the logo's own (`--ax-*` tokens at the top of `console.css`): navy `#0c2a41`, blue
  `#0b89c6`, green `#65a721`, grey `#73817f`. Use the tokens, not new hex values.
- Legacy components (`about.tsx`, `header.tsx`, `hero.tsx`, `services.tsx`, `contact.tsx`, `footer.tsx`,
  `how-it-works.tsx`, `why-choose-us.tsx`, `theme-provider.tsx`) are **not used** by the current page. Do not edit
  them to change the site; remove them only when asked.

## Commands

```bash
npm install
npm run dev      # http://localhost:3000 (console: /login, needs the backend on :8000)
npm run build    # static site in out/
npm run lint
```

## Before you finish a change

- `npm run build` and `npm run lint` pass.
- Check the page at mobile width (375 px) and desktop.
- Docs updated if structure or API usage changed.
