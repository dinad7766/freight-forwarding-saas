# Freight Forwarding SaaS

The local foundation now includes a Transbest public microsite, inquiry capture,
development-only staff sign-in, a tenant-scoped inquiry inbox, and a
company-admin website editor with draft/publish controls. It uses Next.js,
NestJS, and PostgreSQL. This is still a local preview, not the complete
freight-forwarding SaaS; company details and imagery remain placeholders until
approved. See [installationdoc.md](./installationdoc.md) for setup and testing.

## Local setup

Requirements: Node.js 24 LTS (or a compatible current LTS), npm, and PostgreSQL 18. This project was bootstrapped with Postgres.app on macOS.

1. Make the user-local Node.js install and Postgres.app command-line tools
   available in the terminal:

   ```sh
   export PATH="$HOME/.local/lib/node-v24.24.0/bin:$HOME/Applications/Postgres.app/Contents/Versions/18/bin:$PATH"
   ```

   Add this line to your `~/.zprofile` if you want it available in every new
   terminal. Open Postgres.app and ensure its PostgreSQL server is running on
   `localhost:5432`.

2. Create the local database:

   ```sh
   createdb freight_forwarding_dev
   createdb freight_forwarding_test
   ```

3. Copy `apps/api/.env.example` to `apps/api/.env`. Set `DATABASE_URL` to your
   local PostgreSQL username, `AUTH_JWT_SECRET` to a random value of at least
   32 characters, and the demo administrator email/password. The demo password
   must be at least 12 characters. Postgres.app defaults to your macOS username
   and does not require a database password. You can preview quote emails and
   mark quotes sent for the demo without SMTP; no email is delivered in demo
   mode. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
   `SMTP_PASS`, and `SMTP_FROM` in this local file to enable real delivery.
4. Install dependencies and initialize the demo tenant:

   ```sh
   npm install
   npm run db:migrate
   npm run db:seed
   ```

5. In separate terminals, start the API and website:

   ```sh
   npm run dev:api
   npm run dev:web
   ```

Open [http://localhost:3000](http://localhost:3000). The API listens on
`http://localhost:4000`; its health endpoint is `/api/health`.

The inquiry form stores requests in the local database. Use test-only contact
details; this local preview has no public-form rate limiting or production
privacy controls.

## Current scope

- Customer and quote workflows are implemented, including tenant-scoped
  customer records, inquiry linking, and manual or provider-cost quote
  preparation.
- Public single-tenant microsite preview with a quote-inquiry form.
- API validation and PostgreSQL persistence for public inquiries.
- Local-development-only staff sign-in and tenant membership.
- Tenant-scoped staff inquiry inbox and inquiry status updates.
- Tenant-scoped customer creation/listing, with inquiries linkable to existing
  customers or convertible into a customer record.
- Quotes linked to customer inquiries, with USD/INR currency, quantity-based
  line items, staff-entered tax rates, and sent/accepted/declined status
  tracking. Staff can compare manually entered provider buy offers, add a
  percentage markup, preview the customer email, and mark quotes sent in demo
  mode without delivering mail. With SMTP configured, staff can send the
  previewed quote to the customer. Provider buy costs and markup stay internal;
  the Send email action stays visible, reports that no email was sent when SMTP
  is missing, and delivers only when SMTP is configured. A demo-sent quote can
  still be delivered later, including after demo acceptance; successful
  delivery updates its delivery mode, while a failed attempt preserves its
  existing status.
- Tenant-scoped shipment jobs created from accepted quotes; each quote can be
  converted once, and its original commercial details remain linked.
- Company-admin website copy/service editing with draft and publish separation.
- No analytics dashboard or report graphs are implemented yet.
- Production identity, image uploads, custom domains, and tenant-admin user
  management are not implemented yet.
- Replace the clearly labeled demo copy and styling with Transbest-approved
  business information, logo, and photos before publishing.

See [installationdoc.md](./installationdoc.md) for SMTP configuration details.
The next product slice is implementing the confirmed ocean operations workflow.
Shipment routing, bookings, milestones, and documents are not implemented yet.
See the roadmap for remaining decisions and test expectations. Quote tax lines
use staff-entered rates and do not automatically determine GST or other
statutory tax rules.

## Next development handoff

Before expanding shipment operations, confirm the first-release lanes, booking
and cutoff fields, FCL container types, LCL units/minimums/rounding and shared
cost allocation, customs/CHA responsibility, Incoterms, and required documents.
Then implement shipment cargo and parties, FCL/LCL bookings and consolidations,
milestones, and private document handling with tenant-isolation tests. Customer
portal access and finance/ledger work follow once visibility and accounting
rules are agreed. Production OIDC, hosting/storage, public-form abuse controls,
real SMTP verification, and CI remain release-readiness work. See the roadmap
for the complete checklist.

## Start next session here

Resume at
[Start here next session in the project roadmap](./freight-forwarding-SaaS.md#start-here-next-session).
Begin by confirming the ocean operating details with Transbest before adding
shipment or booking fields. For local setup and test commands, use
[installationdoc.md](./installationdoc.md). SMTP is still unconfigured; sending
the current demo quote has not delivered email.

## Test suite

Tests are separated by workspace and layer: API unit tests, API end-to-end
tests against local PostgreSQL, and web component/page tests. Run one area with
`npm run test:api:unit`, `npm run test:api:e2e`, or `npm run test:web`. Run all
three with `npm test` (equivalent to `npm run test:all`). The full suite
requires local PostgreSQL and the separate `freight_forwarding_test` database.
The API end-to-end runner applies migrations and seeds that test database; it
refuses to run against a non-local PostgreSQL server and leaves the development
database untouched. Results currently appear in the terminal only; CI and
persistent test-history reports are deferred backlog work.
