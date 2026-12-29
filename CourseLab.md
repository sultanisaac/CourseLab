# CourseLab — Full Build Prompt (Bimbel & Foreign Language Course Platform)

> **How to use this file:** Copy everything below the line into your AI coding agent (or hand it to a developer) as the master build specification. It is written as direct instructions.

---

## 0. Role & Mission

You are a senior full-stack engineer. Build **CourseLab**, a production-ready, bilingual (Indonesian-first, English toggle) website for a Jakarta-based **Bimbel (tutoring) & Foreign Language Course** business.

The website must deliver this complete customer journey end-to-end:

```
Program & Schedule Page  →  Trial / Class Booking  →  Monthly Tuition Payment  →  Parent / Student Progress Portal
```

Build it to be **maintainable for years**: clean architecture, strict TypeScript, typed data layer, reusable components, and clear folder boundaries so new programs, languages, payment methods, or features can be added without rewrites.

---

## 1. Tech Stack (Mandatory)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 15+ (App Router)** + **React 19** | Server Components by default, Server Actions for mutations, Route Handlers for webhooks/APIs |
| Language | **TypeScript (strict mode)** | `"strict": true`, no `any` |
| Styling | **Tailwind CSS v4** + **shadcn/ui** (Radix primitives) | Brand tokens as CSS variables (see §3) |
| Database / Backend store | **Upstash Redis** (provisioned via **Vercel Marketplace**) | `@upstash/redis` REST client — the **only** data store (see §7) |
| Rate limiting | `@upstash/ratelimit` | Login, register, booking, password reset, contact forms |
| Payments | **Xendit** (Invoices API + Webhooks) | QRIS, Virtual Accounts (BCA, BNI, BRI, Mandiri, Permata), e-wallets (OVO, DANA, ShopeePay, LinkAja), cards |
| Auth | **Custom email + password auth** built in-app | Password hashing with `bcryptjs` (cost 12), sessions stored in Redis (see §6) |
| i18n | **next-intl** | Locale in URL (`/id/...`, `/en/...`) + cookie persistence (see §5) |
| Validation | **Zod** | Every form, Server Action, Route Handler, and webhook payload |
| Forms | **react-hook-form** + `@hookform/resolvers/zod` | |
| Email | **Resend** + **React Email** templates | Verification, password reset, booking confirmation, invoice, receipts (bilingual) |
| Scheduled jobs | **Vercel Cron** | Monthly invoice generation, reminders, overdue checks, Redis backups |
| File storage | **Vercel Blob** | Tutor photos, report-card PDFs, backups |
| Date/time | `date-fns` + `date-fns-tz` | All times stored in UTC, displayed in **Asia/Jakarta (WIB)** |
| Icons | `lucide-react` | |
| Analytics | Vercel Analytics + Speed Insights | |
| Testing | **Vitest** (unit) + **Playwright** (E2E) | |
| Code quality | ESLint (flat config) + Prettier + Husky + lint-staged | |
| Hosting | **Vercel** | Preview deployments per branch |

---

## 2. Course Offering

### 2.1 Foreign Language Courses (7 Languages)

| Language (ID / EN) | Slug | Levels / Certification Path | Exam Prep Programs |
|---|---|---|---|
| Bahasa Mandarin / Mandarin Chinese | `mandarin` | HSK 1–6 (+ YCT for kids) | HSK, HSKK |
| Bahasa Jepang / Japanese | `japanese` | JLPT N5–N1 | JLPT, NAT-Test, Tokutei Ginou (SSW) |
| Bahasa Jerman / German | `german` | CEFR A1–C1 | Goethe-Zertifikat, Ausbildung/Studienkolleg prep |
| Bahasa Inggris / English | `english` | CEFR A1–C2 | IELTS, TOEFL iBT/ITP, TOEIC, Business English |
| Bahasa Indonesia (BIPA) / Indonesian for Foreigners | `indonesian` | BIPA 1–7 | UKBI |
| Bahasa Korea / Korean | `korean` | TOPIK I (1–2), TOPIK II (3–6) | TOPIK, EPS-TOPIK |
| Bahasa Spanyol / Spanish | `spanish` | CEFR A1–C1 (DELE) | DELE, SIELE |

### 2.2 Bimbel (Academic Tutoring)

| Program | Target | Subjects |
|---|---|---|
| Bimbel SD | Grade 1–6 | Matematika, IPA, Bahasa Indonesia, Bahasa Inggris |
| Bimbel SMP | Grade 7–9 | Matematika, IPA, Bahasa Inggris, persiapan ujian sekolah |
| Bimbel SMA | Grade 10–12 | Matematika, Fisika, Kimia, Biologi, Ekonomi, Bahasa Inggris |
| UTBK-SNBT Prep | Grade 12 / gap year | TPS, Literasi, Penalaran Matematika |
| International Curriculum | Cambridge / IB students | Math, Science, English |

### 2.3 Class Formats (applies to every program)

- **Private (1-on-1)**: flexible schedule
- **Semi-private (2–4 students)**
- **Group Class (5–12 students)**: fixed weekly schedule with seat capacity
- **Delivery**: Online (Zoom/Google Meet link), Offline (branch), or Hybrid
- **Age groups**: Kids (5–12), Teens (13–17), Adults/Professional (18+)

> All programs, subjects, levels, schedules, prices, branches, and tutors must be **data-driven** (stored in Redis, managed from the Admin dashboard). **Nothing hardcoded** in page components, so the business can add a new language (e.g., French, Arabic) without code changes.

---

## 3. Brand & Design System

Color branding is taken from **https://lister.co.id/** (extracted from its global theme tokens).

### 3.1 Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `--brand-primary` | **`#003A84`** | Primary navy blue: header, primary buttons, links, headings |
| `--brand-primary-light` | `#0048A6` | Hover states, active nav, gradients |
| `--brand-primary-dark` | `#002A61` | Footer background, pressed states, dark sections |
| `--brand-secondary` | **`#E72E3C`** | Red accent: main CTAs ("Coba Kelas Gratis", "Bayar Sekarang"), badges, highlights |
| `--brand-secondary-light` | `#EB676F` | Hover for red CTAs, soft alerts |
| `--brand-secondary-dark` | `#B82E32` | Pressed red, error emphasis |
| `--surface-muted` | `#EDEDED` | Section backgrounds, cards |
| `--border` | `#E6E6E6` | Borders, dividers |
| `--text-strong` | `#000000` | Headings on light backgrounds |
| `--text-body` | `#333333` | Body copy |
| `--surface-tint` | `#F0F6FF` | Light blue tinted section backgrounds |
| `--white` | `#FFFFFF` | Base background |

Status colors (for portal UI): success `#16A34A`, warning `#F59E0B`, danger = `--brand-secondary`, info = `--brand-primary-light`.

Wire these into Tailwind v4 via `@theme` in `globals.css` and map them to shadcn/ui variables (`--primary`, `--secondary`, `--destructive`, etc.).

### 3.2 Typography

- **Headings:** **Barlow** (700 for H1/H2, 600 for H3/H4), loaded with `next/font/google`
- **Body/UI:** **Roboto** (400 body, 500/600 UI labels)

### 3.3 Design Principles

- Clean, trustworthy, educational: navy-dominant with red used **sparingly** for primary CTAs only
- Mobile-first (most Jakarta parents browse via phone), minimum 44px tap targets
- Each language gets a subtle identity accent (flag emoji/icon + illustration) on cards, but the global palette stays consistent
- WCAG 2.1 AA contrast (white text on `#003A84` and `#E72E3C` both pass for large text and buttons; verify all combinations)
- Skeleton loaders, empty states, and friendly error states for every data view
- Floating **WhatsApp button** (bottom-right) on all public pages with a pre-filled bilingual message

---

## 4. Information Architecture / Sitemap

All routes live under `app/[locale]/...` where `locale ∈ {id, en}`.

### 4.1 Public Marketing Site

| Route | Page | Key Content |
|---|---|---|
| `/` | **Home** | Hero + primary CTA "Coba Kelas Gratis", 7 language cards + Bimbel card, how-it-works (4 steps), why CourseLab, featured tutors, testimonials, stats, pricing teaser, FAQ, final CTA |
| `/program` | **All Programs** | Filterable grid: category (Language / Bimbel), language, age group, format, online/offline, level |
| `/program/bahasa/[language]` | **Language Detail** (×7) | Overview, why learn it, level roadmap (HSK/JLPT/CEFR/TOPIK…), class formats, schedule preview, pricing, tutors for this language, FAQ, CTA |
| `/program/bimbel/[level]` | **Bimbel Detail** (SD/SMP/SMA/UTBK/International) | Subjects, methodology, schedule, pricing, results, CTA |
| `/jadwal` | **Class Schedule** | Weekly calendar/list of group classes with live seat availability; filter by language, level, day, time, branch, online/offline; "Book" button per class |
| `/harga` | **Pricing** | SaaS-style pricing tiers (monthly packages), sessions/month, format comparison table, sibling/multi-course discount note, FAQ about payment methods |
| `/tes-penempatan` | **Free Placement Test** | Short online quiz per language → suggested level → CTA to book trial |
| `/trial` | **Book a Free Trial** | Multi-step booking wizard (see §8.1) |
| `/pengajar` | **Our Tutors** | Tutor directory with filters (language, certification, native speaker) |
| `/pengajar/[slug]` | **Tutor Profile** | Bio, certifications, languages, teaching style, reviews, available slots |
| `/cabang` | **Branches / Locations** | Branch cards with address, Google Maps embed, hours, facilities |
| `/testimoni` | **Testimonials & Results** | Reviews, exam result highlights (e.g., "HSK 4 Passed"), video testimonials |
| `/blog` + `/blog/[slug]` | **Blog / Learning Tips** | SEO content (e.g., "Cara Lulus JLPT N4", "Biaya Kursus Mandarin Jakarta") |
| `/tentang-kami` | **About Us** | Story, mission, team, accreditation |
| `/faq` | **FAQ** | Grouped by Booking, Payment, Classes, Portal |
| `/kontak` | **Contact** | Form + WhatsApp + map |
| `/kebijakan-privasi`, `/syarat-ketentuan`, `/kebijakan-refund` | **Legal** | Privacy (UU PDP compliant), Terms, Refund/Reschedule policy |

> **Slug strategy:** Use Indonesian slugs as canonical route segments for both locales (simpler, consistent) **OR** use next-intl `pathnames` to localize them (`/en/programs`, `/en/schedule`). Pick **localized pathnames via next-intl `pathnames` config** for best SEO, and ensure the language switcher maps correctly between them.

### 4.2 Auth Pages

| Route | Purpose |
|---|---|
| `/masuk` | Login (email + password) |
| `/daftar` | Register (choose account type: **Parent** or **Adult Student**) |
| `/verifikasi-email` | Email verification landing (token from email) |
| `/lupa-password` | Request password reset |
| `/reset-password` | Set new password (token) |

### 4.3 Portal (Authenticated): `/portal/...`

**Parent / Student Portal**

| Route | Content |
|---|---|
| `/portal` | Dashboard: upcoming classes, latest progress, outstanding invoices, announcements |
| `/portal/jadwal` | My schedule (calendar + list), join online-class links, reschedule/cancel request (per policy) |
| `/portal/progres` | Progress: attendance rate, level progression (e.g., HSK 2 → HSK 3), skill radar (Listening/Speaking/Reading/Writing), tutor notes per session, monthly report cards (PDF download) |
| `/portal/tagihan` | Invoices & payments: unpaid/paid list, "Pay Now" (Xendit), receipts download, payment history |
| `/portal/langganan` | My enrollments/subscriptions: active programs, package, renewal date, upgrade/pause/cancel request |
| `/portal/anak` | **Parent only**: manage child profiles, switch active child view |
| `/portal/profil` | Profile, change password, preferred language, notification settings |

**Tutor Portal**: `/tutor/...`

| Route | Content |
|---|---|
| `/tutor` | Today's classes, pending tasks |
| `/tutor/kelas/[sessionId]` | Mark attendance, write session notes, score skills, upload materials |
| `/tutor/siswa` | Assigned students & their progress |
| `/tutor/ketersediaan` | Set weekly availability (used for private/trial slot generation) |

**Admin Dashboard**: `/admin/...`

| Route | Content |
|---|---|
| `/admin` | KPIs: trials booked, trial→paid conversion, active students, MRR, overdue invoices |
| `/admin/program` | CRUD programs, levels, pricing packages |
| `/admin/kelas` | CRUD group classes & recurring schedules, capacity, tutor assignment, branch/online |
| `/admin/trial` | Trial bookings pipeline (New → Confirmed → Attended → Converted / Lost) |
| `/admin/siswa` | Students & parents CRM, enrollments |
| `/admin/pengajar` | Tutor management |
| `/admin/tagihan` | Invoices: generate, resend, mark manual payment, refunds log |
| `/admin/konten` | Testimonials, FAQ, blog posts, announcements, branches |
| `/admin/pengaturan` | Business settings: WhatsApp number, billing day, late fee, reschedule window, Xendit mode |

---

## 5. Internationalization (CRITICAL REQUIREMENT)

**Indonesian (`id`) is the default locale. English (`en`) is available via a toggle.**

### 5.1 The Problem We Must Avoid

Many websites reset the language back to the default when the user navigates to another page. **This must never happen in CourseLab.** Once a user selects English, **every** subsequent navigation (header links, footer links, buttons, cards, redirects after login, redirects after Xendit payment, email links, 404 page, portal pages) must stay in English until the user switches back.

### 5.2 Required Implementation

1. **Locale in the URL**: use `next-intl` with `localePrefix: 'always'` → every page is `/id/...` or `/en/...`. The URL is the **single source of truth**, so refreshing, sharing links, and back/forward buttons all preserve the language.
2. **Cookie persistence**: when the user toggles language, set `NEXT_LOCALE` cookie (1 year, `SameSite=Lax`). Middleware uses it to redirect locale-less URLs (e.g., `/` → `/en` if cookie is `en`; otherwise `/id`).
3. **User preference**: logged-in users have `preferredLocale` saved in their Redis profile; on login, redirect to their preferred locale and use it for all emails/WhatsApp messages.
4. **Locale-aware navigation ONLY**: create `src/i18n/navigation.ts` with next-intl's `createNavigation()` and export `Link`, `redirect`, `useRouter`, `usePathname`, `getPathname`.
   - **Ban `next/link` and `next/navigation` router imports** outside that file via ESLint `no-restricted-imports`. This is what prevents "language resets" caused by a developer using a raw `<Link href="/jadwal">`.
5. **Language switcher** (header + mobile menu + portal top bar):
   - Switches locale **while keeping the current page, dynamic params, and query string** (e.g., `/id/jadwal?bahasa=mandarin` → `/en/schedule?bahasa=mandarin`).
   - Shows `ID | EN` with flag, current one highlighted.
6. **Server-side redirects** (Server Actions, auth guards, post-login, post-logout) must use the locale-aware `redirect()` and include the current locale.
7. **External round-trips**: Xendit `success_redirect_url` / `failure_redirect_url` and every email link must include the user's locale (`https://courselab.id/en/portal/tagihan?status=success`).
8. **Translations**: `messages/id.json` and `messages/en.json`, namespaced by page/feature. Dynamic content in Redis (program names, descriptions, FAQ, blog) stores both languages: `{ id: string; en: string }`.
9. **Formatting**: currency `Rp 1.250.000` (id) / `IDR 1,250,000` (en) via `Intl.NumberFormat`; dates in Asia/Jakarta timezone formatted per locale.
10. **SEO**: `hreflang` alternates (`id`, `en`, `x-default` → `id`) on every page, localized `<title>`/meta descriptions, localized sitemap.
11. **Type safety**: enable next-intl TypeScript augmentation so missing translation keys fail the build.

### 5.3 Acceptance Tests (Playwright, must pass)

- Switch to EN on Home → click through Programs → Language Detail → Schedule → Trial → Pricing → Login → Portal → URL stays `/en/...` and UI stays English on every step.
- Switch to EN, close the tab, open `/` → lands on `/en`.
- Switch to EN on `/id/jadwal?bahasa=korean` → becomes the English equivalent page with `?bahasa=korean` preserved.
- After Xendit payment redirect, the user lands back in their chosen language.
- 404 page renders in the current locale.

---

## 6. Authentication (Email + Password, Built In-App)

No third-party auth provider. Implement it securely ourselves:

- **Register**: name, email, phone (WhatsApp, +62 format validation), password (min 8 chars, 1 letter + 1 number), account type (Parent / Adult Student), consent checkbox (Terms + Privacy, UU PDP).
- **Password hashing**: `bcryptjs` cost 12. Never store or log plain passwords.
- **Email verification**: required before booking a paid class or accessing the portal. Token = random 32-byte hex, stored in Redis with 24h TTL, single-use.
- **Login**: email + password → create session.
- **Sessions**: random 32-byte session ID stored in Redis `session:{id}` (TTL 30 days, sliding renewal); cookie `cl_session` is `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`. Support "log out of all devices" (track `user:{id}:sessions` set).
- **Forgot/Reset password**: token in Redis (1h TTL, single-use); reset invalidates all existing sessions.
- **Rate limiting** (`@upstash/ratelimit`): login 5/15min per IP+email, register 3/hour per IP, reset 3/hour per email.
- **Generic error messages** ("Email atau password salah") to prevent account enumeration.
- **Roles**: `parent`, `student`, `tutor`, `admin`. Tutors and admins are created by admin only (invite email → set password).
- **Route protection**: middleware checks session cookie presence for `/portal`, `/tutor`, `/admin`; each layout/Server Action re-validates the session and role server-side (never trust middleware alone).
- **CSRF**: Server Actions' built-in origin checks + `SameSite` cookies; Route Handlers that mutate state verify `Origin` header.

---

## 7. Data Layer: Upstash Redis (Sole Data Store)

Upstash Redis is the **only** database. Design it carefully:

### 7.1 Principles

- Wrap all Redis access in a typed **repository layer** (`src/server/repositories/*.ts`). **No Redis calls in components.** This keeps the door open to migrate to another database later without touching UI code.
- Every entity has a Zod schema; validate on read and write.
- Use **Hashes** for entities, **Sets** for relations, **Sorted Sets** (score = timestamp) for time-ordered lists and indexes.
- Use `MULTI`/pipelines or **Lua scripts** for operations that must be atomic (booking seats, payment status transitions).
- IDs: `nanoid` or ULID (sortable).
- All money stored as **integers in IDR** (no floats).
- All timestamps stored as UTC epoch ms.

### 7.2 Key Schema (starting point; extend as needed)

| Key | Type | Purpose |
|---|---|---|
| `user:{userId}` | Hash | id, name, email, phone, passwordHash, role, preferredLocale, emailVerifiedAt, createdAt |
| `user:email:{email}` | String | → userId (unique email lookup) |
| `user:{userId}:sessions` | Set | Active session IDs |
| `session:{sessionId}` | Hash (TTL) | userId, role, createdAt, userAgent |
| `token:verify:{token}` / `token:reset:{token}` | String (TTL) | → userId |
| `parent:{userId}:children` | Set | Child student profile IDs |
| `student:{studentId}` | Hash | name, birthDate, schoolLevel, parentId, languages of interest, notes |
| `program:{programId}` | Hash/JSON | slug, category (language/bimbel), language, name{id,en}, description{id,en}, levels, formats, active |
| `programs:all` | Sorted Set | Ordered list of programs |
| `package:{packageId}` | Hash | programId, format, sessionsPerMonth, durationMin, priceMonthly, name{id,en} |
| `class:{classId}` | Hash | programId, level, tutorId, branchId/online, capacity, dayOfWeek, startTime, endTime, startDate, status |
| `class:{classId}:enrolled` | Set | Enrolled student IDs |
| `class:{classId}:seats` | String (counter) | Seats taken (atomic `INCR`/`DECR` with capacity check via Lua) |
| `classes:by-program:{programId}` | Set | Class index |
| `session-occurrence:{occId}` | Hash | classId, date, status, meetingUrl, attendance summary |
| `tutor:{tutorId}` | Hash | profile, languages, certifications, photoUrl, slug |
| `tutor:{tutorId}:availability` | Hash | Weekly availability blocks |
| `slot-hold:{resourceId}:{datetime}` | String (TTL 10 min) | Temporary hold during checkout (`SET NX EX`) prevents double-booking |
| `trial:{trialId}` | Hash | contact info, studentId?, programId, level, preferred slot, status, source, createdAt |
| `trials:by-status:{status}` | Sorted Set | Admin pipeline |
| `enrollment:{enrollmentId}` | Hash | studentId, packageId, classId, status (active/paused/cancelled), billingDay, startDate |
| `invoice:{invoiceId}` | Hash | enrollmentId, payerUserId, period (YYYY-MM), amount, status (PENDING/PAID/EXPIRED/FAILED/REFUNDED), xenditInvoiceId, xenditUrl, paidAt, method |
| `invoices:by-user:{userId}` | Sorted Set | User invoice history |
| `invoice:xendit:{xenditId}` | String | → invoiceId (webhook lookup) |
| `webhook:processed:{eventId}` | String (TTL 7d) | Idempotency guard |
| `attendance:{occId}:{studentId}` | Hash | status (present/absent/late/excused), note |
| `progress:{studentId}:{programId}` | Hash | currentLevel, targetLevel, skill scores, lastUpdated |
| `progress:{studentId}:{programId}:notes` | Sorted Set | Session notes timeline |
| `report:{studentId}:{period}` | Hash | Monthly report card data + PDF blob URL |
| `content:faq`, `content:testimonials`, `post:{slug}`, `branch:{id}` | Hash/JSON | CMS content |
| `settings:business` | Hash | WhatsApp number, billing day, late fee, policies |
| `ratelimit:*` | managed by `@upstash/ratelimit` | |

### 7.3 Caching & Durability

- Public catalog pages (programs, tutors, pricing) use Next.js caching with `revalidateTag()` triggered on admin updates.
- Live seat availability fetched fresh (no cache) or with a short revalidate (≤30s).
- **Backups**: daily Vercel Cron job exports critical keyspaces (users, students, enrollments, invoices, progress) as JSON to **Vercel Blob** (keep 30 days). Also enable Upstash's built-in backups on the plan used.

---

## 8. Core Feature Flows

### 8.1 Trial / Class Booking Wizard (`/trial` and "Book" buttons)

Multi-step, progress indicator, state preserved in URL search params (so refresh/back works):

1. **Choose program**: language or Bimbel → level (or "Not sure? Take placement test")
2. **Choose format**: private / semi-private / group, online / offline (branch)
3. **Choose schedule**: group → pick an existing class with available seats; private/trial → pick a slot from tutor availability (next 14 days, WIB)
4. **Student details**: who is learning (self / child), age, goal; if logged in, prefill & pick child profile
5. **Contact & account**: guest gets a prompt to create an account (email + password) to manage bookings; or continue as guest for a free trial only
6. **Confirm**: summary → submit

On submit:
- Atomically place a `slot-hold` / increment class seats via Lua (reject if full → show alternatives)
- Create `trial:{id}` with status `NEW`
- Send bilingual confirmation email + calendar `.ics` attachment
- Show success page with WhatsApp deep link "Konfirmasi via WhatsApp"
- Notify admin (email + optional WhatsApp)
- Reminder email 24h and 2h before the trial (Vercel Cron)

**Trial pricing**: configurable in admin: free, or a small paid trial fee (paid via Xendit with the same flow as §8.2).

### 8.2 Enrollment & Monthly Tuition Payment (Xendit)

**Enrollment:** after a trial (or directly), the user chooses a package on `/harga` or the program page → logs in → selects student → confirms schedule → first invoice is created.

**Payment flow (Xendit Invoices API, `POST /v2/invoices`):**

1. Server creates our `invoice:{id}` (status `PENDING`) → calls Xendit with:
   - `external_id` = our invoiceId
   - `amount`, `currency: "IDR"`, `payer_email`, `description` (localized), `invoice_duration` (e.g., 3 days)
   - `customer` (name, email, mobile_number), `items` (package line items)
   - `success_redirect_url` / `failure_redirect_url` **with locale** (`/{locale}/portal/tagihan?invoice={id}&status=...`)
   - `payment_methods`: QRIS, VA (BCA, BNI, BRI, MANDIRI, PERMATA), e-wallets (OVO, DANA, SHOPEEPAY, LINKAJA), CREDIT_CARD
   - Use an `Idempotency-key` header = our invoiceId
2. Save `xenditInvoiceId` + `invoice_url`; redirect user to Xendit hosted checkout (or open in a modal/new tab).
3. **Webhook** `POST /api/webhooks/xendit`:
   - Verify `x-callback-token` header equals `XENDIT_WEBHOOK_TOKEN` (constant-time compare) → otherwise 401
   - Validate payload with Zod
   - Idempotency: `SET webhook:processed:{id} NX EX 604800`; if exists → return 200 immediately
   - Map status `PAID`/`SETTLED` → mark invoice `PAID`, set `paidAt`, `method`; activate/renew enrollment; send receipt email; `EXPIRED` → mark expired
   - Status transitions must be atomic and monotonic (never move PAID back to PENDING)
   - Always respond 200 quickly after processing
4. **Never trust the redirect URL as proof of payment.** Only the webhook (or a server-side `GET /v2/invoices/{id}` re-check) changes payment status.

**Monthly recurring billing (Vercel Cron, daily at 07:00 WIB):**
- For each active enrollment whose billing day is in **N days** (configurable, default 7): create next month's invoice (period `YYYY-MM`, idempotent per enrollment+period) → email + portal notification with "Bayar Sekarang" link.
- Reminders: H-3, H-1, due date, and overdue (+3 days).
- Overdue beyond grace period (configurable) → enrollment flagged `PAYMENT_OVERDUE` (admin decides suspension); optional late fee.
- Support **sibling discount** and **multi-course discount** rules (configurable percentage) applied at invoice creation.
- Admin can mark an invoice as paid manually (cash/bank transfer at branch) with an audit note.

**Receipts:** generate a downloadable PDF receipt (bilingual) for every paid invoice.

**Environment:** support Xendit **test mode** and **live mode** via env vars; document how to test with Xendit simulator.

### 8.3 Parent / Student Progress Portal

- **Dashboard cards**: next class (countdown + join button for online), attendance % this month, current level, unpaid invoice alert
- **Progress page**:
  - Level roadmap visualization (e.g., HSK 1 ✓ → HSK 2 ✓ → **HSK 3 (in progress 60%)** → HSK 4)
  - Skill radar chart (Listening, Speaking, Reading, Writing, + Vocabulary/Grammar), using `recharts`
  - Attendance calendar heatmap
  - Tutor session notes timeline (what was learned, homework, tutor comments)
  - Monthly report card (PDF) generated from tutor input
  - Bimbel: subject scores, school exam results input, UTBK tryout scores trend
- **Parent multi-child switcher**: one parent account, multiple children, each with separate progress/billing views
- **Notifications**: in-portal notification center + email (and later WhatsApp) for class reminders, new report cards, invoices
- **Reschedule/cancel requests** per policy window (e.g., ≥24h before class), configurable in admin

### 8.4 Placement Test

- 10–20 question quiz per language (stored in Redis, editable in admin)
- Auto-score → suggested level → CTA "Book a trial at {level}" with level pre-selected
- Capture lead (name, email/WhatsApp) before showing results (with consent)

---

## 9. Recommended Extra Features (Best-Practice Suggestions)

Implement in later phases (see §14) unless trivial:

1. **WhatsApp integration**: floating chat button, deep links with pre-filled messages; later, WhatsApp Business API notifications (reminders, invoices).
2. **Lead capture & conversion**: exit-intent "Free Placement Test" offer, lead magnet downloads (e.g., "Daftar 500 Kosakata HSK 1" PDF) in exchange for email.
3. **Promo/referral codes**: discount codes at checkout; referral program ("Ajak teman, dapat diskon 1 bulan").
4. **Social proof**: exam results wall, Google Reviews widget, student count, tutor credentials badges (native speaker, certified).
5. **Online class integration**: store Zoom/Meet links per session, shown only to enrolled students 15 minutes before class.
6. **Learning materials**: tutors upload PDFs/audio per session; students download in the portal.
7. **Announcement banner**: admin-controlled top banner (promos, holiday schedules).
8. **Holiday calendar**: Indonesian public holidays skip sessions automatically; make-up session scheduling.
9. **Pause subscription**: parents can request pausing (e.g., during school holidays) without losing their seat.
10. **SEO landing pages**: e.g., `/kursus-mandarin-jakarta-selatan`, `/kursus-bahasa-jepang-online` targeting local search intent.
11. **PWA**: installable portal with app icon for parents.
12. **Audit log**: admin actions (manual payments, price changes, refunds) recorded for accountability.

---

## 10. SEO, Performance & Accessibility

- `generateMetadata` per page (localized), Open Graph images (dynamic OG via `next/og`), canonical URLs
- `sitemap.ts` (both locales with alternates) and `robots.ts` (disallow `/portal`, `/tutor`, `/admin`, `/api`)
- **Structured data (JSON-LD)**: `EducationalOrganization`, `Course` (per program), `LocalBusiness` (per branch), `FAQPage`, `Review`/`AggregateRating`, `BreadcrumbList`
- Core Web Vitals targets: LCP < 2.5s, CLS < 0.1, INP < 200ms; Lighthouse ≥ 90 on all public pages (mobile)
- `next/image` with proper sizes, `next/font`, minimal client JS (Server Components by default, `"use client"` only where needed)
- Accessibility: semantic HTML, keyboard navigation, focus rings, ARIA labels on icon buttons, form errors announced, `lang` attribute matches locale

---

## 11. Security & Compliance

- All secrets in environment variables; never exposed to the client (only `NEXT_PUBLIC_*` for safe values)
- Zod validation on every input; output encoding (React default); no `dangerouslySetInnerHTML` except sanitized blog content
- Security headers via `next.config` (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy)
- Rate limiting on all public mutation endpoints
- Xendit webhook token verification + idempotency
- Role-based authorization checked server-side on **every** Server Action and Route Handler (parents can only see their own children; tutors only their assigned students)
- **UU PDP (Indonesian Personal Data Protection Law)**: explicit consent at registration, privacy policy, data export & account deletion request flow, minimal data collection for children
- Error monitoring hooks (Sentry-ready, optional)

---

## 12. Project Structure

```
courselab/
├─ messages/
│  ├─ id.json
│  └─ en.json
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ (marketing)/        # Home, program, jadwal, harga, pengajar, blog, etc.
│  │  │  ├─ (auth)/             # masuk, daftar, lupa-password, reset-password, verifikasi-email
│  │  │  ├─ portal/             # Parent/Student portal (protected)
│  │  │  ├─ tutor/              # Tutor portal (protected)
│  │  │  ├─ admin/              # Admin dashboard (protected)
│  │  │  ├─ layout.tsx          # NextIntlClientProvider, fonts, header/footer
│  │  │  └─ not-found.tsx
│  │  ├─ api/
│  │  │  ├─ webhooks/xendit/route.ts
│  │  │  └─ cron/               # generate-invoices, reminders, backups (protected by CRON_SECRET)
│  │  ├─ sitemap.ts
│  │  └─ robots.ts
│  ├─ components/
│  │  ├─ ui/                    # shadcn/ui primitives
│  │  ├─ layout/                # Header, Footer, LanguageSwitcher, WhatsAppButton
│  │  ├─ marketing/             # Hero, ProgramCard, PricingTable, TestimonialCarousel
│  │  ├─ booking/               # Wizard steps
│  │  └─ portal/                # Dashboard cards, ProgressChart, InvoiceTable
│  ├─ i18n/
│  │  ├─ routing.ts             # locales, defaultLocale 'id', localePrefix 'always', pathnames
│  │  ├─ navigation.ts          # createNavigation → Link, redirect, useRouter, usePathname
│  │  └─ request.ts
│  ├─ server/
│  │  ├─ redis.ts               # Upstash client singleton
│  │  ├─ repositories/          # users, sessions, programs, classes, trials, enrollments, invoices, progress
│  │  ├─ services/              # auth, booking, billing, xendit, email, reports
│  │  ├─ actions/               # Server Actions grouped by feature
│  │  └─ auth/                  # session helpers, requireUser(), requireRole()
│  ├─ lib/
│  │  ├─ schemas/               # Zod schemas (shared client/server)
│  │  ├─ format.ts              # currency/date formatters (locale + Asia/Jakarta)
│  │  └─ utils.ts
│  ├─ emails/                   # React Email templates (bilingual)
│  ├─ middleware.ts             # next-intl locale routing + auth cookie gate
│  └─ styles/globals.css        # Tailwind v4 @theme brand tokens
├─ scripts/
│  └─ seed.ts                   # Seed 7 languages, Bimbel programs, packages, sample classes, tutors, admin user
├─ tests/
│  ├─ unit/
│  └─ e2e/                      # Playwright, including i18n persistence tests (§5.3)
├─ vercel.json                  # Cron schedules
├─ .env.example
└─ README.md
```

---

## 13. Environment Variables (`.env.example`)

```bash
# App
NEXT_PUBLIC_SITE_URL=https://courselab.id
NEXT_PUBLIC_WHATSAPP_NUMBER=62812xxxxxxx

# Upstash Redis (auto-injected by Vercel Marketplace integration)
KV_REST_API_URL=
KV_REST_API_TOKEN=
# (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN; support both names)

# Auth
SESSION_COOKIE_NAME=cl_session
AUTH_SECRET=            # random 32+ bytes, used for signing tokens if needed

# Xendit
XENDIT_SECRET_KEY=      # xnd_development_... or xnd_production_...
XENDIT_WEBHOOK_TOKEN=   # from Xendit dashboard → Callbacks
XENDIT_MODE=test        # test | live

# Email (Resend)
RESEND_API_KEY=
EMAIL_FROM="CourseLab <noreply@courselab.id>"
ADMIN_NOTIFICATION_EMAIL=

# Cron
CRON_SECRET=            # Vercel Cron Authorization header check

# Vercel Blob
BLOB_READ_WRITE_TOKEN=
```

---

## 14. Delivery Phases & Acceptance Criteria

Build in this order; each phase must be deployable and tested before moving on.

### Phase 1: Foundation
- Next.js + TS strict + Tailwind v4 + shadcn/ui + brand tokens + fonts
- next-intl routing (`id` default, `en`), locale-aware navigation, ESLint ban on raw `next/link`
- Header (logo, nav, language switcher, "Masuk", red CTA "Coba Kelas Gratis"), footer, WhatsApp button
- Upstash Redis client + repository pattern + seed script
- ✅ **Done when:** i18n persistence Playwright tests (§5.3, navigation parts) pass; Lighthouse ≥ 90

### Phase 2: Marketing Site & Catalog
- Home, Programs, 7 Language detail pages, Bimbel pages, Pricing, Tutors, Branches, About, FAQ, Contact, Legal
- Schedule page with filters and live seat counts
- SEO metadata, JSON-LD, sitemap, robots
- ✅ **Done when:** all pages fully bilingual, data-driven from Redis, mobile-responsive

### Phase 3: Auth
- Register, verify email, login, logout, forgot/reset password, sessions, roles, rate limiting
- ✅ **Done when:** unit tests for hashing/session/token logic; E2E register → verify → login → logout

### Phase 4: Booking
- Trial wizard, placement test, atomic seat/slot holds, confirmation emails + `.ics`, reminders, admin trial pipeline
- ✅ **Done when:** concurrent booking test proves no overbooking of a full class

### Phase 5: Payments (Xendit)
- Enrollment, invoice creation, hosted checkout, webhook with token check + idempotency, receipts, monthly cron billing, reminders, discounts, manual payment
- ✅ **Done when:** full test-mode flow works (QRIS + VA simulated), duplicate webhooks are harmless, redirect returns to the user's locale

### Phase 6: Portals
- Parent/Student portal (dashboard, schedule, progress, invoices, enrollments, children, profile)
- Tutor portal (attendance, notes, skill scores, availability)
- Admin dashboard (CRUD + KPIs + settings)
- ✅ **Done when:** parent sees only their children's data (authorization tests), report card PDF downloads work

### Phase 7: Polish & Launch
- Extra features from §9 as prioritized, backups cron, security headers, error pages, analytics, final Lighthouse/a11y audit, README with setup + Xendit test instructions + deployment guide

---

## 15. Coding Standards

- Server Components by default; keep client components small and leaf-level
- Business logic lives in `src/server/services`, not in components or route files
- Every Server Action: `validate (Zod) → authenticate → authorize → execute → revalidate → return typed result`
- Consistent result type: `{ ok: true, data } | { ok: false, error: { code, message } }` with localized error messages
- No magic strings for Redis keys: centralize in `src/server/keys.ts`
- Meaningful commit messages; small PR-sized steps
- Write README sections for: local setup, seeding, env vars, running tests, Xendit test mode, deploying to Vercel, connecting Upstash via Vercel Marketplace

---

## 16. Final Deliverables

1. Complete Next.js codebase following the structure above
2. Seed script with realistic sample data (7 languages, 5 Bimbel programs, packages with IDR pricing, 10+ group classes, 8 tutors, 1 admin)
3. Bilingual translation files with **no missing keys** in either locale
4. Passing unit + E2E test suites (including i18n persistence and payment webhook tests)
5. `.env.example`, `vercel.json` (cron), and a thorough `README.md`
6. Deployed preview on Vercel connected to Upstash Redis (Vercel Marketplace) and Xendit test mode

**Start with Phase 1. Before writing code, output a short implementation plan for the phase, then build it.**
