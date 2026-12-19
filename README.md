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
   and does not require a database password.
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

- At the last check, `main` was clean and synced with `origin/main`; the latest
  commits are `728225c` (staff tools and site publishing) and `0c60fa8` (test
  suite and documentation).
- Public single-tenant microsite preview with a quote-inquiry form.
- API validation and PostgreSQL persistence for public inquiries.
- Local-development-only staff sign-in and tenant membership.
- Tenant-scoped staff inquiry inbox and inquiry status updates.
- Company-admin website copy/service editing with draft and publish separation.
- No analytics dashboard or report graphs are implemented yet.
- Production identity, image uploads, custom domains, and tenant-admin user
  management are not implemented yet.
- Replace the clearly labeled demo copy and styling with Transbest-approved
  business information, logo, and photos before publishing.

The recommended next product slice is tenant-scoped customer records and
staff-created quotes linked to inquiries. Start with manual quote line items;
confirm currencies, pricing units, validity, and terms first. The roadmap
describes the focused API, UI, and tenant-isolation tests to add with this work.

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
