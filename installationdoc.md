# Installation and Local Testing

Status as of 19 December 2026. This document records the local setup and
application work completed so far. The general project roadmap is in
[freight-forwarding-SaaS.md](./freight-forwarding-SaaS.md).

**Next session:** Start with the [roadmap handoff](./freight-forwarding-SaaS.md#start-here-next-session);
confirm operational requirements before implementing shipment features.

## Installed environment

- Node.js 24.24.0 and npm 11.21.3 are installed under the current user's home
  directory; no administrator password is needed to run them.
- Postgres.app is installed at `~/Applications/Postgres.app`. PostgreSQL 18.7
  is running on `localhost:5432`.
- The local database `freight_forwarding_dev` exists. Its schema has been
  migrated and the demo `transbest` tenant has been seeded.
- Staff can compare provider buy offers, create a percentage-marked-up customer
  quote, preview the customer message, and mark it sent in demo mode without
  sending email. SMTP settings are optional; configure them locally to enable
  real email delivery.
- Workspace dependencies are installed. Local API settings are in
  `apps/api/.env`, which is ignored by Git; the shareable template is
  `apps/api/.env.example`.
- Initial application code was committed as `e2d5ab5`
  (`Build Transbest microsite foundation`). Tenant-scoped customer records,
  inquiry linking, and manual quote workflows are implemented.
- Local smoke checks have confirmed the web app and API respond. If the browser
  reports `ERR_CONNECTION_REFUSED`, start the servers using the commands below.

## Make the local tools available

Run this in each new terminal, or add it to `~/.zprofile`:

```sh
export PATH="$HOME/.local/lib/node-v24.24.0/bin:$HOME/Applications/Postgres.app/Contents/Versions/18/bin:$PATH"
```

Open Postgres.app and make sure its server is running before starting the API.
Postgres.app's local default is the current macOS username with no database
password.

## First-time setup or a fresh checkout

From the repository root:

```sh
npm install
```

Create the local database if it does not already exist:

```sh
createdb freight_forwarding_dev
createdb freight_forwarding_test
```

Copy the environment template:

```sh
cp apps/api/.env.example apps/api/.env
```

In `apps/api/.env`, replace `YOUR_MACOS_USERNAME`, set `AUTH_JWT_SECRET` to a
random value of at least 32 characters, and set a unique
`DEMO_ADMIN_PASSWORD` of at least 12 characters. This seed password is for the
local demo account only; do not reuse it for another service.

To enable real quote email delivery, configure `SMTP_HOST`, `SMTP_PORT`,
`SMTP_SECURE` (`true` or `false`), `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in
the same ignored local `.env` file. Keep SMTP credentials private and do not
commit them. Without complete SMTP settings, the quote page still previews the
message and can mark the quote sent for demo tracking; it clearly indicates
that no email was delivered.

Then apply the migrations and seed the demo tenant:

```sh
npm run db:migrate
npm run db:seed
```

Do not overwrite the existing `apps/api/.env` when setting up this already
configured machine; it contains the local connection settings.

## Start the website and API

Use two terminals from the repository root. Ensure the PATH command above has
been run in each terminal.

Terminal 1:

```sh
npm run dev:api
```

Terminal 2:

```sh
npm run dev:web
```

Open the public website at [http://localhost:3000](http://localhost:3000).
The API listens at `http://localhost:4000`; check
[http://localhost:4000/api/health](http://localhost:4000/api/health) for its
health response.

## What is implemented

- A responsive, single-tenant Transbest public website preview.
- An inquiry form that validates input and saves it to PostgreSQL for the
  seeded Transbest tenant.
- A NestJS API with request validation, tenant lookup, and a health endpoint.
- A local staff dashboard with a tenant-scoped inquiry inbox and status updates.
- A tenant-scoped customer directory with customer creation and inquiry linking.
- Staff can create a customer from an inquiry or link an existing customer;
  original inquiry details remain unchanged.
- Staff can record multiple provider offers for a linked inquiry, compare
  provider/currency/buy totals, and create customer quotes with a percentage
  markup on the selected buy cost. The first version does not convert currency;
  each customer quote uses the selected provider offer's currency.
- Staff can also create manual quotes in USD or INR, with line-item totals,
  staff-entered tax rates, and a 30-day default validity. Draft quotes show an
  email preview before staff can mark them sent in demo mode or send via
  configured SMTP. The Send email action stays visible and reports that no
  email was sent when SMTP is not configured. Demo mode does not deliver email;
  a demo-sent quote, including one already accepted for the demo, can be emailed
  later after SMTP is configured. Delivery failures preserve the quote's
  existing status. Customer emails contain sell pricing, not provider names,
  buy costs, or markup.
- Quote tax amounts are calculated from the quote subtotal; tax applicability
  and rates must be confirmed by finance staff. Automatic GST/tax rules are not
  implemented.
- Staff can convert an accepted quote into one tenant-scoped shipment job and
  view the job with its original quote, customer, and inquiry. The accepted
  quote remains unchanged.
- A company-admin editor for website copy and services, with private drafts and
  an explicit publish action.
- The public site reads published content only; saved drafts stay private.
- Inquiry status options are `NEW`, `CONTACTED`, `QUALIFIED`, `QUOTED`, and
  `CLOSED`. Assignment and email notifications are not implemented.
- A Prisma schema, initial migration, local seed command, and npm workspace
  scripts.

The website's company details and artwork are demo placeholders. The inquiry
form stores submissions locally and does not send email. Use test information
only; the public form has no rate limiting or production privacy controls.

There is a local-development-only staff sign-in preview at
[http://localhost:3000/staff/login](http://localhost:3000/staff/login). The demo
administrator email is `admin@transbest.local`; its randomly generated
password is stored in the ignored `apps/api/.env` file as
`DEMO_ADMIN_PASSWORD`. Keep it local and do not commit or reuse it elsewhere.
To display it in a terminal, run `grep '^DEMO_ADMIN_PASSWORD=' apps/api/.env`
from the repository root and copy only the value inside the quotes.
To reset the demo password, set a new `DEMO_ADMIN_PASSWORD` in that file and
run `npm run db:seed`; this re-hashes the configured password.

After sign-in, `/staff` displays the signed-in user and active tenant and links
to `/staff/inquiries`. Company administrators can also edit site copy at
`/staff/site`; drafts do not affect the public website until explicitly
published. The development login endpoint is disabled when the API runs with
`NODE_ENV=production`; production OIDC authentication has not been selected or
configured. Image uploads, visual preview, inquiry assignment, and email
notifications are not implemented.

## Browse the database in VS Code

The VS Code PostgreSQL extension can connect to the local server with:

- Server: `localhost`
- Port: `5432` (under **Advanced**)
- Authentication type: **No Password**
- Username: `digambardabade`
- Database: `freight_forwarding_dev`
- Connection name: for example, `Freight Forwarding Local`

In the database explorer, expand
`Freight Forwarding Local > Databases > freight_forwarding_dev > Schemas`.
Expand `public > Tables`, not the `System` schema. Refresh the Tables node if
the list is stale. The application tables are:

- `tenants` — includes the seeded Transbest tenant.
- `app_users` — local demo staff account with a one-way password hash.
- `memberships` — ties a staff user to a tenant and role.
- `customers` — tenant-scoped customer and primary-contact records.
- `inquiries` — receives submissions from the local website form.
- `quotes`, `quote_lines`, and `quote_tax_lines` — customer-linked manual quote
- snapshots and staff-recorded decisions; `provider_offers` stores tenant-
  scoped buying offers, and quotes retain the selected offer and cost/markup
  snapshot for internal staff use.
- `shipments` — one tenant-scoped job per accepted quote, retaining the quote
  as the commercial source.
- `site_profiles` — stores tenant-scoped draft and published website content.
- `_prisma_migrations` — records applied schema migrations.

The `information_schema` and `System` entries are PostgreSQL metadata, not
application business tables. In the VS Code query editor, run SQL queries such
as:

```sql
SELECT slug, display_name FROM public.tenants;
SELECT * FROM public.inquiries;
```

In a `psql` terminal, list application tables with:

```text
\dt public.*
```

Logo/photo uploads, custom domains, ocean routing/bookings/milestones/documents,
customer portal, and finance features have not been implemented.
Confirm Transbest-approved copy, logo, photos, and contact details before
publishing or presenting this as the company's live website.

The site has responsive layout rules for mobile-sized screens. The browser
smoke test verified the website and inquiry flow in a browser; no physical
iPhone or Android device test has been completed yet.

## Checks already run

- `npm run build` — web and API builds passed.
- `npm run lint` — both workspaces passed.
- `npm run test:api:unit` — API unit tests passed.
- `npm run test:api:e2e` — all 12 API end-to-end tests passed, covering
  sign-in, tenant scoping, draft/publish visibility, role restrictions, and
  inquiry status updates, customer creation/linking, provider-offer comparison
  and tenant isolation, markup and quote totals, email-preview privacy,
  demo-send without delivery, mocked SMTP success/failure, accepted-quote
  conversion, idempotency, and shipment tenant isolation.
- `npm run test:web` — web component and page tests passed, covering public
  published content, inquiry submission, login, inbox status updates, and site
  publishing, customer creation/linking, provider-offer comparison, marked-up
  quote creation, email preview/demo-send, quote decisions, and shipment
  conversion/listing.
- Latest `npm test` run — all 33 tests passed: 7 API unit, 12 API end-to-end,
  and 14 web tests.
- `npm run db:migrate` and `npm run db:seed` — applied the migrations and
  seeded the demo tenant, staff account, and starter site profile.
- `npm audit --omit=dev` — no production dependency advisories reported.
- Browser smoke test — submitted an inquiry and confirmed it was saved; test
  rows were removed afterward.
- Browser end-to-end walkthrough — submitted an inquiry, created its customer,
  compared provider offers, created a USD 1,380 quote from a USD 1,200 buy cost
  with 15% markup, delivered it to a local-only SMTP test sink, recorded
  acceptance, and created a shipment job. The walkthrough account and test
  records remain in the development database for inspection; no external email
  was sent.
- Latest browser walkthrough — submitted a fresh FCL inquiry, created its
  customer and a USD 1,980 quote from a USD 1,800 provider offer with 10%
  markup, previewed the email, marked it sent for demo, recorded acceptance, and
  created a shipment job. SMTP was disabled, so no email was delivered; the
  local test records remain available in the development database.
- The current quote screen previews the complete message and offers a clearly
  labeled demo-only sent action when SMTP is not configured. This action never
  sends mail. The Send email action remains visible; when SMTP is missing it
  explains that no email was sent. A demo-sent quote can still be emailed later,
  including after demo acceptance; successful delivery updates its delivery
  status.
- Real SMTP delivery has not been tested; configure local SMTP settings before
  attempting to send an actual customer email. Automated send tests mock SMTP.

## What comes next

Customer records, inquiry linking, provider-cost and manual quotes, quote
preview/demo-sent tracking, and accepted-quote-to-job conversion are
implemented. SMTP delivery is optional. Next, confirm
operational requirements and build ocean routing, bookings, milestones, and
documents as detailed in [freight-forwarding-SaaS.md](./freight-forwarding-SaaS.md).
Keep end-to-end data in `freight_forwarding_test`.

Expanded shipment operations follow this slice. LCL allocation, customs
responsibility, milestones/documents, and accounting rules need confirmation
before those features. Production OIDC, hosting, file storage, and public-form
abuse controls also remain undecided or incomplete. CI and persistent
test-result history are on the backlog, not currently configured.

## Start next session here

Resume at
[Start here next session in the project roadmap](./freight-forwarding-SaaS.md#start-here-next-session).
1. Confirm supported ocean lanes, FCL container types, LCL measurement units,
   minimums/rounding and cost allocation, booking cutoffs, required shipment
   parties and documents, customs/CHA responsibility, and Incoterms.
2. Implement shipment cargo/parties, FCL and LCL bookings/consolidations,
   milestones, customs responsibility, and private documents with tenant-scoped
   API/UI tests.
3. Define customer-visible tracking/document permissions, then implement the
   customer portal.
4. Confirm accounting rules with finance before implementing the ledger,
   shipment margin, and P&L. Address production identity, hosting/storage,
   public-form abuse controls, SMTP verification, CI, monitoring, and backups
   as release-readiness work.

## Test suite commands

Tests live alongside their owning workspace. API end-to-end tests use the
separate local database `freight_forwarding_test`; the runner derives its
connection settings from `apps/api/.env`, applies migrations, and seeds only
that test database. It rejects non-local PostgreSQL URLs, so the development
database is not modified by the end-to-end suite.

- API unit tests:

  `apps/api/src/**/*.spec.ts`

- API end-to-end tests: `apps/api/test/**/*.e2e-spec.ts`
- Web component/page tests: `apps/web/src/**/*.test.ts` and `*.test.tsx`

From the repository root, run an individual suite with
`npm run test:api:unit`, `npm run test:api:e2e`, or `npm run test:web`. Run
everything with `npm test` or `npm run test:all`. The API end-to-end suite
requires local PostgreSQL and the `freight_forwarding_test` database to exist.
It applies migrations and seeds that database automatically; test records
created by the suite are cleaned up afterward. It does not need the development
database to be migrated or seeded first.

## Troubleshooting

- **`ERR_CONNECTION_REFUSED` on port 3000:** start `npm run dev:web` in a
  terminal and keep it open.
- **The website loads but inquiries fail:** start `npm run dev:api` and confirm
  PostgreSQL is running in Postgres.app.
- **API database connection error:** check `apps/api/.env`, the PostgreSQL
  server status, and that `freight_forwarding_dev` exists.
- **`node` or `npm` not found:** run the PATH command in the terminal session
  or add it to `~/.zprofile`, then open a new terminal.
