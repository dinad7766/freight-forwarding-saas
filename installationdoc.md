# Installation and Local Testing

Status as of 19 December 2026. This document records the local setup and
application work completed so far. The general project roadmap is in
[freight-forwarding-SaaS.md](./freight-forwarding-SaaS.md).

## Installed environment

- Node.js 24.24.0 and npm 11.21.3 are installed under the current user's home
  directory; no administrator password is needed to run them.
- Postgres.app is installed at `~/Applications/Postgres.app`. PostgreSQL 18.7
  is running on `localhost:5432`.
- The local database `freight_forwarding_dev` exists. Its schema has been
  migrated and the demo `transbest` tenant has been seeded.
- Workspace dependencies are installed. Local API settings are in
  `apps/api/.env`, which is ignored by Git; the shareable template is
  `apps/api/.env.example`.
- The web and API development servers are currently running. If this setup is
  reopened later and the browser reports `ERR_CONNECTION_REFUSED`, start them
  using the commands below.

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
```

Copy the environment template and replace `YOUR_MACOS_USERNAME` with the
username used by your local PostgreSQL server:

```sh
cp apps/api/.env.example apps/api/.env
```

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
- A Prisma schema, initial migration, local seed command, and npm workspace
  scripts.

The website's company details and artwork are demo placeholders. The inquiry
form stores submissions locally and does not send email. Use test information
only; this demo does not yet have authentication, a staff inbox, rate limiting,
or production privacy controls.

The tenant website editor, logo/photo uploads, publication workflow, customer
portal, shipment operations, and finance features have not been implemented.
Confirm Transbest-approved copy, logo, photos, and contact details before
publishing or presenting this as the company's live website.

## Checks already run

- `npm run build` — web and API builds passed.
- `npm run lint` — both workspaces passed.
- `npm test` — API unit test passed.
- `npm run test:e2e --workspace @transbest/api` — four API end-to-end tests
  passed against local PostgreSQL.
- `npm audit --omit=dev` — no production dependency advisories reported.
- Browser smoke test — submitted an inquiry and confirmed it was saved; test
  rows were removed afterward.

## Troubleshooting

- **`ERR_CONNECTION_REFUSED` on port 3000:** start `npm run dev:web` in a
  terminal and keep it open.
- **The website loads but inquiries fail:** start `npm run dev:api` and confirm
  PostgreSQL is running in Postgres.app.
- **API database connection error:** check `apps/api/.env`, the PostgreSQL
  server status, and that `freight_forwarding_dev` exists.
- **`node` or `npm` not found:** run the PATH command in the terminal session
  or add it to `~/.zprofile`, then open a new terminal.
