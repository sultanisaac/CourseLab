# CourseLab

Bilingual (**Indonesian `id` default**, **English `en` toggle**) Bimbel (academic tutoring) & Foreign Language Course platform for Jakarta, built with Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui, `next-intl`, Upstash Redis, Xendit Payments, and Resend.

## Feature Highlights (All 7 Phases Complete)

- **Bilingual i18n (`next-intl`)**: Default Indonesian (`/id/...`) with strict English (`/en/...`) toggle, localized URLs (`/id/jadwal` <-> `/en/schedule`), persistent `NEXT_LOCALE` cookie across reloads/tabs/auth/checkout redirects, and ESLint enforcement banning raw `next/link` imports.
- **Data-Driven Marketing Catalog**: Home, filterable Programs (`/program`), 7 Foreign Language tracks (Mandarin, Japanese, German, English, Indonesian/BIPA, Korean, Spanish), 5 Bimbel tracks (SD, SMP, SMA, UTBK-SNBT, International), live WIB Schedule (`/jadwal`), Pricing (`/harga`), Tutors, Branches, Testimonials, Blog, About, FAQ, rate-limited Contact form, and UU PDP Legal pages.
- **Built-In Redis Auth**: Email + Password with `bcryptjs` (cost 12), single-use verification & password-reset tokens, 30-day sliding `HttpOnly` sessions with multi-device revocation, `@upstash/ratelimit`, and role-based guards (`parent`, `student`, `tutor`, `admin`).
- **Trial Booking & Placement Test**: Free 7-language Placement Test (`/tes-penempatan`), 6-step URL-synced Trial Booking Wizard (`/trial`), atomic Redis Lua/NX seat locking (zero overbooking), downloadable `.ics` invites, WhatsApp confirmation links, and hourly reminder cron.
- **Xendit Tuition Billing**: Enrollment checkout (`/portal/tagihan`), automatic Sibling & Multi-Course IDR discounts, Xendit Invoices API v2 + local Test Simulator (QRIS / BCA VA / Expired), constant-time webhook token verification + 7-day idempotency, downloadable bilingual PDF receipts, daily billing cron, and Admin manual payments with audit notes.
- **Role Portals with Responsive Navigation**:
  - **Desktop (`>= 768px`)**: Collapsible left sidebar with icon-rail mode and persisted open/close state.
  - **Mobile (`< 768px`)**: Fixed bottom navigation bar with horizontal scroll for all portal links.
  - **Parent/Student Portal**: Multi-child switcher, schedule & reschedule requests, SVG 6-axis skill radar, downloadable bilingual monthly PDF report cards, strict row-level ownership authorization (`403` across users), and UU PDP data export / deletion requests.
  - **Tutor Portal**: Class attendance, tutor session notes, 6-skill scoring, and weekly WIB availability editor.
  - **Admin Dashboard**: Live KPIs, Programs/Classes/Tutors/Announcements CRUD, Trial Pipeline, Students CRM, Invoices & Manual Payments, and Business Settings.
- **Launch Polish & Compliance**: Security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), PWA manifest (`/manifest.webmanifest`), dismissible top announcement banner, bilingual error boundaries, sanitized daily Redis backup cron (`/api/cron/backup`), JSON-LD, dynamic Open Graph images, `sitemap.xml`, and `robots.txt`.

---

## 1. Local Setup

### Prerequisites

- Node.js 20+ (tested on Node 24)
- `pnpm` 10+

### Install & Run

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000` (redirects to `/id` by default, or `/en` once switched).

> **Local Zero-Config Mode:** When `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL`, `XENDIT_SECRET_KEY`, and `RESEND_API_KEY` are left blank in `.env.local`, CourseLab automatically uses a pre-seeded in-memory Redis store, prints verification/reset/invoice preview links in the terminal, and enables the local Xendit Test Simulator.

---

## 2. Pre-Seeded Demo Login Accounts

All 4 account holders are pre-seeded automatically in local dev/test and by `pnpm seed`. Locally, 1-click quick-login cards appear on `/id/masuk` and `/en/login` (automatically hidden on Vercel production unless `ENABLE_DEMO_LOGIN=true`).

| Role        | Name                                | Email                  | Default Password     | Portal Home  |
| ----------- | ----------------------------------- | ---------------------- | -------------------- | ------------ |
| **Parent**  | Ibu Ratna Wijaya (owns Alya & Bima) | `parent@courselab.id`  | `CourseLabDemo123!`  | `/id/portal` |
| **Student** | Kevin Pratama                       | `student@courselab.id` | `CourseLabDemo123!`  | `/id/portal` |
| **Tutor**   | Laoshi Mei Lin                      | `tutor@courselab.id`   | `CourseLabDemo123!`  | `/id/tutor`  |
| **Admin**   | CourseLab Admin                     | `admin@courselab.id`   | `CourseLabAdmin123!` | `/id/admin`  |

---

## 3. Seeding Upstash Redis

Once you add Upstash Redis credentials to `.env.local`, seed your live database:

```bash
pnpm seed
```

- Populates 12 programs (7 languages + 5 Bimbel), 5 packages, 12 group classes, 8 tutors, 3 placeholder Jakarta branches, 8 FAQs, 6 testimonials, 4 blog posts, 7 placement quizzes, business settings, sample student progress/attendance, announcements, and the 4 demo accounts.
- Override default passwords via `SEED_ADMIN_PASSWORD` and `SEED_DEMO_PASSWORD` in `.env.local`.

---

## 4. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` and configure as you connect services:

| Variable                                | Required | Description                                                                                                                               |
| --------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                  | Yes      | Canonical URL (e.g. `https://courselab.id` or `http://localhost:3000`)                                                                    |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`           | Yes      | Digits only with country code (`62812...`) for floating WhatsApp CTA                                                                      |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Prod     | Upstash Redis REST credentials (auto-injected by Vercel Marketplace; also supports `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) |
| `SESSION_COOKIE_NAME`                   | Optional | Defaults to `cl_session`                                                                                                                  |
| `AUTH_SECRET`                           | Prod     | Random 32+ byte secret (`openssl rand -hex 32`)                                                                                           |
| `XENDIT_SECRET_KEY`                     | Prod     | Xendit API key (`xnd_development_...` for test mode, `xnd_production_...` for live)                                                       |
| `XENDIT_WEBHOOK_TOKEN`                  | Prod     | Verification token from Xendit Dashboard -> Settings -> Callbacks                                                                         |
| `XENDIT_MODE`                           | Optional | `test` (default) or `live`                                                                                                                |
| `RESEND_API_KEY`                        | Prod     | Resend API key for transactional emails                                                                                                   |
| `EMAIL_FROM`                            | Prod     | Verified sender address, e.g. `"CourseLab <noreply@courselab.id>"`                                                                        |
| `ADMIN_NOTIFICATION_EMAIL`              | Optional | Admin email for trial/contact alerts                                                                                                      |
| `CRON_SECRET`                           | Prod     | Bearer secret used by Vercel Cron for `/api/cron/*` routes                                                                                |
| `BLOB_READ_WRITE_TOKEN`                 | Optional | Vercel Blob token for external assets/backups                                                                                             |

---

## 5. Running Quality Checks & Tests

```bash
pnpm typecheck     # Strict TypeScript check (tsc --noEmit)
pnpm lint          # ESLint flat config (including locale-safe navigation import rule)
pnpm test:unit     # Vitest unit tests (i18n, auth, atomic booking, billing, portals, backups)
pnpm build         # Production Next.js build
pnpm test:e2e      # Playwright E2E suite (Phases 1 to 7; run pnpm build first)
```

---

## 6. Testing Xendit Payments (Test Mode)

### Option A: Local Simulator (Zero External Account Needed)

1. Leave `XENDIT_SECRET_KEY` blank in `.env.local` and run `pnpm dev`.
2. Log in as Parent (`parent@courselab.id`), go to `/id/portal/tagihan` (or `/en/portal/invoices`).
3. Create an enrollment invoice -> redirected to `/checkout-simulator/xnd_sim_...`.
4. Click **Simulate Pay via QRIS** or **Simulate Pay via BCA Virtual Account** -> triggers the real webhook processor, redirects back preserving your active locale, marks the invoice `PAID`, and unlocks the downloadable PDF receipt.

### Option B: Live Xendit Sandbox (`xnd_development_...`)

1. In the [Xendit Dashboard](https://dashboard.xendit.co/) (switched to **Test Mode**), copy your Secret API Key into `XENDIT_SECRET_KEY` and set `XENDIT_MODE=test`.
2. Under **Settings -> Callbacks -> Invoices**, set the webhook URL to `https://<your-domain>/api/webhooks/xendit` and copy the Callback Verification Token into `XENDIT_WEBHOOK_TOKEN`.
3. Use Xendit's Test Mode simulated QRIS / Virtual Account payment button on the hosted checkout page; verify the webhook delivers `200 OK` and updates the invoice in `/portal/tagihan`.

---

## 7. Deploying to Vercel + Connecting Upstash Redis (Vercel Marketplace)

1. Push this repository to GitHub and import it in the [Vercel Dashboard](https://vercel.com/new).
2. In your Vercel Project, open **Storage -> Create Database -> Upstash -> Upstash for Redis** (via Vercel Marketplace) and connect it to the project. Vercel automatically injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` across Preview & Production environments.
3. Add your remaining production environment variables (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `AUTH_SECRET`, `CRON_SECRET`, `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`, `RESEND_API_KEY`, `EMAIL_FROM`).
4. Deploy! Because Vercel Hobby limits accounts to daily crons (max 2), all 3 cron jobs are triggered via the included GitHub Actions workflow (`.github/workflows/cron-jobs.yml`) instead of `vercel.json`:
   - `/api/cron/trial-reminders` (hourly)
   - `/api/cron/billing` (daily at 00:00 UTC)
   - `/api/cron/backup` (daily at 02:00 UTC)
     After deploying, add `APP_URL` and `CRON_SECRET` in your GitHub repo's **Settings -> Secrets and variables -> Actions** (matching the `CRON_SECRET` set in Vercel), or schedule the 3 GET endpoints on a free external service like `cron-job.org` with header `Authorization: Bearer <CRON_SECRET>`.
5. After the first deploy, run `pnpm seed` once against your Upstash Redis credentials to populate the initial catalog and admin account, then update placeholder addresses, WhatsApp number, and IDR pricing from `/id/admin/pengaturan` and `/id/admin/program`.
