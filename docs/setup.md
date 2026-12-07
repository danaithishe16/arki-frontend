# Frontend setup and next steps

## Run the website

```bash
git clone https://github.com/danaithishe16/arki-frontend.git
cd arki-frontend
npm install
npm run dev        # http://localhost:3000
npm run build      # static output in out/ — upload out/ to any static host
```

The repo has both `package-lock.json` and `pnpm-lock.yaml`; use **npm** (and delete `pnpm-lock.yaml` when
convenient) so installs are reproducible.

## Sign in to the staff console

1. Start the backend (in the backend folder): `make up`, `make migrate`, `make seed`, then `make run`.
2. Create the first admin once (in the backend folder):
   `make superadmin email=you@example.com first=Your last=Name` — it asks for the password.
3. `npm run dev` here, open http://localhost:3000/login (or "Sign in" in the website header) and sign in.

Another API address: set `NEXT_PUBLIC_API_URL` (for example in `.env.local`) to `https://<api-host>/api/v1`.

## Website content, photos and messages

The website reads its text and photos from the backend and sends the contact form there; with the API down it
shows its built-in text and the form reports an error.

1. Backend: `make migrate` (adds the cms tables) and `make sync-permissions` (adds `arki.cms.message.read` and
   `arki.cms.message.update`); add the website origin to `CORS_ORIGINS`.
2. Give the people who edit the website `arki.cms.page.update` and `arki.cms.content.publish`, and the people who
   answer messages `arki.cms.message.read` / `.update` (Super Admin has all).
3. In the console: **Website content** → change a section → Save draft → Preview → Publish.
4. Production: `NEXT_PUBLIC_API_URL=https://<api-host>/api/v1 npm run build` and redeploy. Published changes show
   on the live site without a rebuild; a rebuild refreshes the text in the HTML that search engines read.

## Build the rest (portal, admin, field app)

| # | Step | Done when |
| --- | --- | --- |
| 1 | Decide hosting with server rendering (Node server or Vercel); remove `output: "export"` | `npm run build && npm start` serves the site |
| 2 | Move the current page into `app/[locale]/(public)/page.tsx`; add `next-intl` with `en`/`am` | `/en` and `/am` both render |
| 3 | Generate `lib/api.ts` from the backend OpenAPI (`/api/v1/openapi.json`) with `openapi-typescript` | Typed client compiles |
| 4 | Auth pages (login, OTP, forgot/reset password) + `middleware.ts` protection | Login sets cookies; protected routes redirect |
| 5 | Admin shell: layout, sidebar from `GET /me/permissions`, users & roles screens | Super admin can create a role and user (done: shell, login, dashboard, customers, users and roles, audit log, services, service requests) |
| 6 | Customer portal: requests, assets, documents, invoices, profile | Customer sees own records by fiscal year |
| 7 | Booking: dynamic form renderer from the service's JSON schema | Website booking creates a request (done: booking form on each service page → `POST /public/service-requests`) |
| 8 | CMS admin + public pages from CMS blocks | Editing a page in admin changes the site (done for the home page: Website content, Photos, Messages) |
| 9 | Field PWA (offline cache, photos, checklist, signature) | Technician completes a job offline, syncs later |
| 10 | AI chat widget (public + portal) | Answers stream with sources |
