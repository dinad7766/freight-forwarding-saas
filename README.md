# Freight Forwarding SaaS

The initial local foundation is a Transbest public microsite and inquiry API. It
uses Next.js for the web app, NestJS for the API, and PostgreSQL for local data.
Business details and imagery on the website are demo placeholders until approved.
See [installationdoc.md](./installationdoc.md) for the setup completed so far
and local testing instructions.

## Local setup

Requirements: Node.js 24 LTS (or a compatible current LTS), npm, and PostgreSQL
18. This project was bootstrapped with Postgres.app on macOS.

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
   ```

3. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` to
   your local PostgreSQL username. Postgres.app defaults to your macOS username
   and does not require a password.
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
details; do not enter real customer information while this demo has no
authentication, rate limiting, or production privacy controls.

## Current scope

- Public single-tenant microsite preview with a quote-inquiry form.
- API validation and PostgreSQL persistence for public inquiries.
- No production authentication, staff editor, file uploads, or tenant
  authorization is implemented yet.
- Replace the clearly labeled demo copy and styling with Transbest-approved
  business information, logo, and photos before publishing.
