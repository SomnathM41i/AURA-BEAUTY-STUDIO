# AURA BEAUTY STUDIO: website and salon manager (demo)

A demo website and booking and CRM back office for **AURA BEAUTY STUDIO, Koregaon Park, Pune**.

Everything in the database is demo data. Service details, prices and contact information
marked *awaiting confirmation* still need the owner's approval
(see [docs/RESEARCH.md](docs/RESEARCH.md)).

**Stack:** Laravel 12 · PHP 8.2+ · React 19 · Inertia 2 · TypeScript · Tailwind CSS v4 · Vite · SQLite

---

## Quick start

```bash
composer install
npm install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
touch database/database.sqlite   # Windows: type nul > database\database.sqlite
php artisan migrate --seed
npm run build
php artisan serve             # http://127.0.0.1:8000
```

For development with hot reload, run `composer dev` (it starts the server, queue and Vite together).

To send automatic reminders and follow-ups, run the scheduler in a second terminal:

```bash
php artisan schedule:work     # runs salon:dispatch-messages every 5 minutes
```

You can also click **WhatsApp → Run now** in the admin area.

To reset the demo to a clean state at any time:

```bash
php artisan migrate:fresh --seed
```

The demo appointments are generated relative to today, so the calendar always looks current.

## Demo login

| URL | Email | Password |
|---|---|---|
| http://127.0.0.1:8000/login (footer → *Staff login*) | `owner@aura-demo.test` | `AuraDemo@2026` |

Before sharing the demo, override these values with `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` in `.env`, then re-seed.
Public registration is disabled: only staff accounts created by the seeder can sign in.

## What's included

### Public website
- **Home:** hero, signature services, Hair Botox spotlight, the studio, how booking works, gallery, Instagram, map.
- **Services & Rates:** a rate card editable from the admin area. Services without a confirmed price show *Price on consultation*. Sample services carry an *Awaiting confirmation* badge.
- **Gallery:** category filters and a keyboard-accessible lightbox.
- **About** and **Contact:** embedded map, directions, call and WhatsApp links.
- **Book online** (`/book`): service → date → time → details → review → confirmation with a reference number (e.g. `AURA-6QVEUE`).
  - Every request starts as **pending** until the salon confirms it.
  - Customers can also send their request on WhatsApp as a prefilled message.
- **Promotions** appear only while they are active and within their dates. The historical opening offer of 50% off is stored as expired and is never shown.

### Admin area (`/admin`)
- **Dashboard:** today's schedule, pending approvals, a bookings-by-day chart (with table view), most-booked services, WhatsApp outbox and recent activity.
- **Appointments:**
  - List with tabs, search and filters, plus a day/week/month calendar.
  - Detail page: confirm, complete (with a follow-up date), reschedule, mark no-show, cancel with a reason, reopen, internal notes and a timeline.
- **Customers (CRM):** search, profile with history, create/edit/delete, consent flags, and a CSV export that asks for the password again and is logged.
- **Services & Prices**, **Promotions**, **Gallery** and **Business settings:** contact details, address, hours, booking rules, booking policy, testimonials (only those with permission) and logo.
- **WhatsApp:**
  - Message outbox, editable templates with placeholders, and automation timings (reminder hours, follow-up delay).
  - API connection status and a test message.

## Booking rules

| Rule | Where to change it |
|---|---|
| Opening hours per weekday, closed dates | Business settings |
| Slot interval (default 30 min) | Business settings |
| Chairs / capacity (default 2 simultaneous appointments) | Business settings |
| Minimum notice (60 min) and how far ahead bookings open (45 days) | Business settings |

How the rules are enforced:
- Pending and confirmed appointments both hold a chair.
  - When a booking comes in, the request is checked against both. A slot that is full, partly overlapping, outside opening hours or too soon is rejected.
  - When staff confirm a booking, it is checked only against other **confirmed** appointments, so two confirmed bookings can never exceed capacity.
- Submissions are serialised with a cache lock and a database transaction, which prevents race conditions.
- Allowed status changes:
  - `pending → confirmed | cancelled`
  - `confirmed → completed | cancelled | no_show`
  - `cancelled → pending`
  - `no_show → completed`

## WhatsApp integration

Choose the mode with `WHATSAPP_DRIVER` in `.env`:

| Driver | What happens |
|---|---|
| `click_to_chat` *(default)* | The message is prepared and saved to the outbox. Staff press **Open in WhatsApp**, and WhatsApp opens with the text filled in for them to send. Nothing is sent automatically. |
| `simulated` | Messages are logged as *simulated* for demonstrations. They are clearly labelled and never delivered. |
| `cloud_api` | Sends through the WhatsApp Business Cloud API. Fill in `WHATSAPP_CLOUD_PHONE_NUMBER_ID`, `WHATSAPP_CLOUD_ACCESS_TOKEN` and the other `WHATSAPP_CLOUD_*` values. Meta requires approved message templates for business-initiated messages outside the 24-hour window. |

Credentials are read only on the server. The admin screen shows masked values and never sends secrets to the browser.

Consent rules:
- **Booking updates** (acknowledgement, confirmation, reschedule, cancellation) go only to customers who ticked *Send me booking updates on WhatsApp*. Reminders and follow-ups need the same consent.
- **Offers** need separate marketing consent, which is off by default.
- A customer marked **opted out** (for example after replying STOP) receives nothing. Every template ends with "Reply STOP to stop WhatsApp updates."
- No message is ever marked *sent* unless staff sent it or the Cloud API accepted it.

## Tests

```bash
php artisan test
```

There are 40 tests. They cover booking validation, capacity and overlap prevention, confirmation-time double-booking, signed confirmation links, status transitions, rescheduling, reminder consent and opt-out, promotion expiry, the protected export, admin authentication, and customer and service management.

## Project map

| Path | Purpose |
|---|---|
| `config/salon.php`, `config/whatsapp.php` | Default salon details and integration settings |
| `app/Services/AvailabilityService.php` | Slot generation and capacity checks |
| `app/Services/BookingService.php` | Booking requests, status transitions, rescheduling |
| `app/Services/WhatsApp/` | Gateways (click-to-chat, simulated, Cloud API), templates, consent, reminder dispatcher |
| `database/seeders/SalonContentSeeder.php` | Services, gallery, templates and promotions taken from the salon's public Instagram |
| `database/seeders/DemoDataSeeder.php` | Fictional "(Demo)" customers and appointments |
| `resources/js/pages/public/` | Public website pages |
| `resources/js/pages/admin/` | Admin pages |
| `resources/css/app.css` | Brand design tokens (colours, fonts, arch and wood-slat motifs) |
| `docs/RESEARCH.md` | Research sources, findings and the list of items for owner confirmation |
| `docs/screenshots/` | Desktop, mobile and admin screenshots |

## Brand system (summary)

| Element | Values | Source |
|---|---|---|
| Palette: ivory `#FBF7F0`, cream, blush, gold `#B8893E` / deep gold, ink `#2B211C`, cocoa, mint/teal | sampled colours | The salon's gold-foil logo on ivory, the blush promo artwork, and the studio's mint chairs and wood-slat walls |
| Type: **Cinzel** (display, echoing the logo's serif capitals), **Cormorant Garamond** italic (accents), **Jost** (body) | self-hosted fonts | |
| Motifs: arched image frames and a fine vertical-slat texture | | The studio's arched LED mirrors and wood-slat walls |

## Deploying on shared hosting (Hostinger)

Two files are included for hosting where the project folder is the website root:

- **`.htaccess`** (project root) sends every request into `public/` and blocks `.env`, `.git` and the application folders.
- **`public/deploy.php`** is a deployment page protected by `DEPLOY_KEY`.

First deployment:

1. Deploy the repository with hPanel's Git deployment. Hostinger runs `composer install` for you.
2. In File Manager, copy `.env.example` to `.env` and set:
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_URL=https://your-domain`
   - `DEPLOY_KEY=` followed by 32 or more random characters (`php -r "echo bin2hex(random_bytes(24));"`)
   - optionally `DEMO_ADMIN_PASSWORD`
3. Open `https://your-domain/deploy.php`, enter the key and press **Deploy now**. It pulls the code, installs packages, generates `APP_KEY`, creates the SQLite database, migrates and caches. Then press **Seed demo data** once.
4. The checks panel lists anything still missing.

Later updates: push to `main`, then press **Deploy now**.

To switch the page off, empty `DEPLOY_KEY`. Every action is logged to `storage/logs/deploy.log`.

Shared hosting has no Node.js, so the compiled CSS and JavaScript in `public/build` is committed to the repository. The **build assets** GitHub Action rebuilds and commits it automatically whenever the frontend changes on `main`, so nobody has to run `npm run build` by hand. Wait for its "Build assets for …" commit (about 2 minutes) before deploying. Run `git pull` before starting new work so your copy of `public/build` stays in sync.

## Before going live

See the owner-confirmation list in [docs/RESEARCH.md](docs/RESEARCH.md#items-that-need-owner-confirmation). Then:

1. Set `SALON_DEMO_MODE=false`. This hides the demo banner, and `php artisan migrate:fresh --seed` then seeds the salon content and staff login without the demo customers or appointments.
2. Set a real `DEMO_ADMIN_EMAIL` and a strong `DEMO_ADMIN_PASSWORD` before seeding.
3. Configure HTTPS, mail and the scheduler (cron: `* * * * * php artisan schedule:run`).
