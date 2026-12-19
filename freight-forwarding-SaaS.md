# Freight Forwarding SaaS — Project Plan

## Purpose and upkeep

This is the working roadmap for the project. Before starting project work, review this file for scope, status, and dependencies. After completing a task, update the relevant checklist and status, and add or revise follow-up work when needed. Mark work complete only after its implementation and relevant checks have been verified.

## Current status

- **Project stage:** Local public microsite, inquiry capture, staff sign-in, website editing, inquiry inbox, tenant-scoped customers, provider-cost quote preparation and email preview/demo tracking, and accepted-quote-to-shipment conversion implemented; ocean operations, documents, and finance remain.
- **Repository status:** Customer, inquiry, provider-offer, quote preview/send, and initial shipment-job workflows are implemented; ocean operations are the next development slice.
- **Implemented slice:** Responsive Next.js public microsite preview, validated inquiry form/API, PostgreSQL persistence, local-only staff login with hashed demo credentials and tenant membership, company-admin site editing with separate draft/published content, tenant-scoped inquiry viewing/status updates, customer creation/listing and inquiry linking, manual and provider-cost quotes, email preview and explicit demo-sent tracking, optional SMTP delivery, and one-time conversion of accepted quotes into tenant-scoped shipment jobs. Production OIDC, account administration, image uploads, and production controls are not implemented.
- **Current database schema:** `public.tenants`, `public.app_users`, `public.memberships`, `public.inquiries`, `public.customers`, `public.provider_offers`, `public.quotes`, `public.quote_lines`, `public.quote_tax_lines`, `public.shipments`, `public.site_profiles`, and Prisma's `public._prisma_migrations`. Shipment routing, booking, milestone, and document tables do not exist yet.
- **Database inspection:** Local PostgreSQL can be inspected with `psql` or the PostgreSQL extension in VS Code. Configure `localhost:5432`, database `freight_forwarding_dev`, user `digambardabade`, and the extension's `No Password` authentication; application tables are under `Schemas > public > Tables`.
- **Responsive status:** The microsite has responsive CSS for narrow/mobile viewports. Browser smoke testing has passed, but physical iOS/Android device testing has not been done.
- **Initial customer:** Transbest India.
- **Confirmed first operations scope:** Ocean imports and exports; both FCL and LCL; LCL consolidation may be handled by Transbest or a partner; customs/CHA service may be handled by Transbest or by the customer/requesting party.
- **Tenant database strategy:** Hybrid selected: shared PostgreSQL with tenant isolation by default; dedicated databases/clusters for tenants that require them.
- **Product direction:** Build a multi-tenant SaaS product with an editable public company microsite for each tenant; Transbest India is the first tenant, not a one-off hardcoded deployment.
- **Technology choices:** Foundation selected and scaffolded with Next.js/React/TypeScript, NestJS/TypeScript, PostgreSQL, Prisma, and npm workspaces. Hosting, identity provider, file storage, and accounting requirements remain open.
- **Local environment:** Node.js 24.24.0 is installed user-locally; Postgres.app with PostgreSQL 18.7 is installed under the user's Applications folder and running locally. The end-to-end suite uses a separate `freight_forwarding_test` database. Docker is not installed.
- **Next milestone:** Confirm the first-release ocean operating details, then implement shipment parties/cargo, FCL and LCL bookings/consolidations, customs responsibility, milestones, and private documents. Customer portal and finance follow after visibility and accounting rules are agreed; production identity, hosting/storage, public-form abuse controls, SMTP verification, CI, monitoring, and backups remain launch-readiness work.

## Start here next session

Begin with item 1 in [Next-development handoff](#next-development-handoff):
confirm the ocean workflow with Transbest before adding schema or UI fields.
Keep SMTP disabled until local credentials and a real test recipient are
configured. The latest browser walkthrough reached quote preview, demo-send,
acceptance, and shipment creation; no email was delivered.

## Next-development handoff

Use this order for the next development session:

1. **Confirm operations with Transbest:** supported ocean lanes; FCL container
   types; LCL units, minimums, rounding, and shared-cost allocation; booking
   cutoffs; required parties, references, and documents; customs/CHA
   responsibility; and Incoterms.
2. **Build shipment operations:** cargo/party records, bookings and schedules,
   FCL containers, LCL consolidations, shared-cost allocation, customs tracking,
   milestones, and private documents. Add tenant-scoped API and UI tests with
   the features.
3. **Define and build customer access:** decide which quote, status, and
   documents are shareable, then add customer authentication and authorization.
4. **Agree finance rules before coding finance:** confirm chart of accounts,
   posting rules, currencies, fiscal periods, shipment margin, and P&L examples
   with the finance owner/accountant.
5. **Prepare the pilot:** select production identity, hosting/data residency,
   object storage, domain verification, public-form abuse controls, CI,
   monitoring, backups/recovery, and complete real SMTP verification.

## Product goal

Help freight forwarders manage shipments from quote through delivery and financial close, with appropriate visibility for their customers.
Give each forwarding company a simple branded public website that it can maintain without developer help.

## Initial MVP

The first release is ocean-first and must cover both import/export and FCL/LCL workflows. Keep air and road extensible in the shared model, but defer their specialized workflows until the ocean process is validated.

### Core workflow

1. Onboard a forwarding company and publish its editable public microsite.
2. A public visitor submits a general inquiry or quote request on that microsite.
3. Staff review the inquiry, convert it into a customer record as appropriate, and prepare a quote.
4. The customer accepts the quote and staff create a shipment/job.
5. Staff record routing, parties, references, dates, and shipment milestones.
6. Staff attach and organize private shipment documents.
7. Staff record buy/sell charges, invoices, vendor bills, and payments.
8. Customers securely view only their shared quote, shipment status, and documents.
9. Finance reviews shipment margin and company profit and loss from posted accounting data.

### Initial scope

- Organizations, users, roles, and tenant-isolated data.
- A standard public microsite template per tenant, with a simple editor for company name, logo, photos, services, and contact information.
- Public inquiry and quote-request forms, with an internal staff inbox and notification flow.
- Customer and carrier records.
- Quotes and quote acceptance.
- Ocean bookings, vessel/voyage, ports, cutoffs, and schedule details.
- FCL container records and LCL consolidations that may contain shipments for multiple customers.
- Shipment/job cargo details, container/consolidation relationships, and customer-visible milestones.
- Master and house bills of lading and ocean document management.
- Per-shipment customs/CHA responsibility: Transbest, customer/requesting party, or nominated broker; track service status, required documents, and charges without automating customs filing in the first release.
- Authenticated customer portal and secure shipment tracking.
- Accounts receivable/payable documents and payments.
- A double-entry general ledger and ledger-backed profit-and-loss reporting.
- Shipment-level revenue, cost, and margin reporting.
- Customer-facing view of explicitly shared shipment information.

### Defer until the core workflow is validated

- Tax filing, payroll, bank reconciliation, and statutory reports until the operating jurisdictions and accounting requirements are confirmed.
- Automated customs filing.
- Broad, real-time carrier integrations.
- Supporting every transport mode and shipment type at launch.

## Proposed technical architecture

These are recommended defaults for planning, not irreversible decisions. Keep the first release as a modular monolith; do not introduce microservices before scale or team boundaries require them.

### Technology choices

| Area                      | Proposed choice                                                                                                                            | Rationale / notes                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository structure      | One repository using npm workspaces; currently `apps/web` and `apps/api`, with shared packages added when needed                           | Keeps the frontend and backend independently understandable while making shared types and local setup manageable.                              |
| Web application           | Next.js, React, and TypeScript                                                                                                             | One typed web application for tenant public microsites, staff operations, and customer-facing portal pages.                                    |
| UI                        | Tailwind CSS with accessible, purpose-built components                                                                                     | Responsive operations screens, forms, tables, and customer views.                                                                              |
| API                       | NestJS with TypeScript and REST; OpenAPI to be added with the API contracts                                                                | Explicit domain modules, validated API contracts, and generated/maintained API documentation.                                                  |
| Database                  | Managed PostgreSQL                                                                                                                         | Relational transactions, constraints, reporting queries, and row-level security suit tenant and accounting data.                               |
| Tenant database placement | Hybrid: shared PostgreSQL clusters with `tenant_id` and row-level security by default; dedicated databases/clusters for qualifying tenants | Balances operational scale and cost with stronger isolation options.                                                                           |
| Data access               | Prisma migrations/client with the PostgreSQL driver adapter, and reviewed SQL for complex financial reports                                | Typed application access; database constraints and SQL remain authoritative for financial invariants and reporting.                            |
| Authentication            | OpenID Connect identity provider; provider to be selected                                                                                  | Keep sign-in separate from tenant membership and business authorization. Select based on budget, region, and customer requirements.            |
| File storage              | S3-compatible object storage, separated into public site assets and private shipment documents                                             | Keep file bytes outside PostgreSQL; authorize private downloads and publish only approved site images.                                         |
| Background jobs           | Add a Redis-backed queue only when needed                                                                                                  | Use for notifications, imports, and external integrations; keep simple synchronous flows simple initially.                                     |
| Testing                   | TypeScript unit tests, PostgreSQL integration tests, and Playwright end-to-end tests                                                       | Cover domain rules, database constraints, tenant isolation, and complete user workflows.                                                       |
| CI and deployment         | GitHub Actions; Docker images; managed application/database hosting                                                                        | Keep builds repeatable. Choose the cloud/region after data-residency, support, and cost requirements are known.                                |
| Local development         | Node.js 24, npm workspaces, PostgreSQL 18 via Postgres.app                                                                                 | Docker is not currently installed. The initial inquiry slice stores only text in PostgreSQL; local/object file storage is not implemented yet. |
| Monitoring                | Structured logs, error reporting, and uptime/backup monitoring                                                                             | Exclude credentials and unnecessary personal or shipment data from logs.                                                                       |

### Application boundaries

```mermaid
flowchart LR
    subgraph ACTORS["People"]
        VISITOR[Public visitor]
        STAFF[Forwarder staff]
        CUSTOMER_USER[Forwarder's customer]
        PLATFORM_ADMIN[Platform administrator]
    end

    subgraph INGRESS["Domains and request routing"]
        DNS[Platform subdomain or verified customer domain]
        EDGE[DNS, CDN, TLS, rate limits, and host routing]
    end

    subgraph WEB["Next.js web application"]
        SITE[Published tenant microsites]
        STAFF_APP[Staff workspace and site editor]
        PORTAL[Customer portal and tracking view]
    end

    subgraph SERVICES["NestJS modular API"]
        IDENTITY[Identity, tenant resolution, and role checks]
        SITE_API[Site profiles, inquiries, and quote requests]
        OPS[Customers, quotes, ocean bookings, FCL/LCL, cargo, customs coordination, and tracking]
        FINANCE[Charges, invoices, payments, and accounting ledger]
        REPORTS[Shipment margin and P&L reports]
        ONBOARD[Tenant onboarding and domain management]
    end

    subgraph DATA["Data and asynchronous services"]
        TENANT_DIRECTORY[(Platform tenant-to-database directory)]
        DB_ROUTER[Authorized tenant database router]
        SHARED_DB[(Shared PostgreSQL clusters<br/>tenant_id + row-level security)]
        DEDICATED_DB[(Dedicated PostgreSQL databases/clusters)]
        PUBLIC_ASSETS[(Published site images)]
        PRIVATE_FILES[(Private shipment documents)]
        QUEUE[Background job queue]
        WORKER[Email and integration worker]
    end

    IDP[OIDC identity provider]
    EMAIL[Email provider]
    CARRIER_SYSTEMS[Optional future carrier/agent systems]

    VISITOR --> DNS
    STAFF --> DNS
    CUSTOMER_USER --> DNS
    DNS --> EDGE
    EDGE --> SITE
    EDGE --> STAFF_APP
    EDGE --> PORTAL
    STAFF_APP --> IDP
    PORTAL --> IDP
    SITE --> SITE_API
    STAFF_APP --> IDENTITY
    PORTAL --> IDENTITY
    IDENTITY --> SITE_API
    IDENTITY --> OPS
    IDENTITY --> FINANCE
    IDENTITY --> REPORTS
    IDENTITY --> DB_ROUTER
    SITE_API --> DB_ROUTER
    SITE_API --> PUBLIC_ASSETS
    SITE_API --> QUEUE
    OPS --> DB_ROUTER
    OPS --> PRIVATE_FILES
    OPS --> QUEUE
    FINANCE --> DB_ROUTER
    REPORTS --> DB_ROUTER
    DB_ROUTER --> TENANT_DIRECTORY
    DB_ROUTER --> SHARED_DB
    DB_ROUTER --> DEDICATED_DB
    QUEUE --> WORKER
    WORKER --> EMAIL
    WORKER --> DB_ROUTER
    WORKER -. optional future integration .-> CARRIER_SYSTEMS
    PLATFORM_ADMIN --> ONBOARD
    ONBOARD --> TENANT_DIRECTORY
    ONBOARD --> EDGE
    IDP --> IDENTITY
```

The same deployed application serves all tenants; onboarding does not create a separate codebase or application deployment for each customer. The browser must not connect directly to PostgreSQL or receive storage credentials. The API resolves the tenant from a verified hostname and authenticated membership, then authorizes every request. Public inquiry endpoints are rate-limited and accept only validated fields; private tracking and financial data require customer/staff authorization.

### Scale and tenant database placement

- Start with a shared PostgreSQL cluster for normal tenants. Every tenant-owned row carries a `tenant_id`; API authorization and PostgreSQL row-level security enforce isolation.
- Maintain a control-plane tenant directory that maps each tenant to a database placement (`shared pool` or `dedicated database/cluster`). Keep connection credentials in a secrets manager, not in tenant records.
- Route requests only after resolving and authorizing the tenant. A dedicated tenant database still uses the same application/API contracts and migration process.
- Add dedicated database placement for tenants with contractual, regulatory, data-residency, or measured performance needs. Shard shared tenants across clusters when operational metrics justify it.
- Keep web/API instances stateless and horizontally scalable; use CDN caching for public site assets/pages, database connection pooling, and background queues for slow/retryable work.
- “Millions of tenants” and “millions of simultaneous active users” are different capacity targets. The architecture is designed to scale, but capacity and cost cannot be promised from framework choice alone; define peak request/concurrency/data targets and load-test before making an availability commitment.

### Tenant onboarding and custom domains

1. A platform administrator creates a tenant record, initial tenant administrator, default settings, and membership. Generate a tenant slug and immediately publish a starter microsite at a shared URL such as `transbest.<platform-domain>`.
2. The tenant administrator uses the staff app to edit company name, logo, photos, services, contact details, and other allowed fields, then previews and publishes changes.
3. If the tenant owns a domain, it can connect a subdomain for the public website (for example, `www.customer-domain.com`). Do not require it to repoint its main website domain.
4. The platform issues a DNS TXT challenge to verify domain ownership. After verification, the tenant adds the required CNAME (or provider-specific equivalent) to the SaaS ingress.
5. The platform activates the public-site host mapping and provisions a managed TLS certificate. The custom URL becomes active after DNS changes propagate and certificate issuance succeeds. The staff app remains available at the shared SaaS URL; a separate custom app hostname can be added if needed.
6. On every request, the ingress accepts only configured/verified hostnames. The application resolves the hostname to a tenant, then the API verifies that the signed-in user is a member of that tenant. A domain is routing information, never an authorization credential.

The shared microsite URL can be available as soon as the tenant is provisioned. A custom domain cannot be promised immediately: the customer's DNS administrator must make the DNS change, and verification/certificate issuance must complete first. Keep the shared URL available during setup and provide clear DNS instructions and status.

### Multi-tenant and security design

- Model each forwarding company as a `tenant`; Transbest India is the first tenant. A freight forwarder's customers are separate `customer` records within that tenant.
- Store custom hostnames in a `tenant_domains` table with a globally unique normalized hostname, verification status, TLS status, and tenant reference. Only verified/active hostnames may resolve to a tenant.
- Treat public microsite images as a separate asset class from private shipment documents; expose only approved assets belonging to a published site.
- Put a non-null `tenant_id` on every tenant-owned business record. Include it in unique constraints and foreign keys where practical to prevent cross-tenant references.
- Keep platform subscription plans, subscription invoices, and the SaaS operator's own accounting in a separate platform schema or database with separate authorization from tenant business data.
- Enforce tenant scope in the API and use PostgreSQL row-level security as defense in depth. Set tenant context transaction-locally; never trust a tenant ID supplied by the browser as authorization.
- Separate platform administration, tenant administration, operations, finance, and customer-portal permissions.
- Keep document objects private; authorize each upload/download against the associated tenant and shipment.
- Use TLS, managed secrets, least-privilege service accounts, audit events for sensitive changes, and tested backups/restores.
- Keep client branding and preferences tenant-configurable; do not fork or hardcode the product for the first customer.

### User roles and permission model

Use configurable role-based access control (RBAC) within each tenant. Roles are permission bundles, not hard-coded job titles; one user may hold more than one role. Every permission is still constrained by tenant membership and, for customer-portal users, by ownership of the specific customer account.

| Role                                    | Recommended default access                                                                                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform administrator                  | Operates the SaaS platform. No routine access to tenant business data; any exceptional support access is time-limited, purpose-limited, and audited.                                                     |
| Company administrator                   | Manages the forwarding company's users, role assignments, site, domains, and tenant settings. Finance posting/approval permissions remain separately grantable.                                          |
| MD / executive                          | Company-wide dashboard, shipment performance, and P&L read access; may approve configured high-impact actions. Does not automatically receive company-administrator or routine data-editing permissions. |
| Sales                                   | Public inquiries, customer prospects, customer records, and quote preparation/send actions. Internal cost and margin access is separately permissioned.                                                  |
| Operations manager / staff              | Assigned shipments, operational parties, routing, milestones, and operational work. No ledger posting by default.                                                                                        |
| Documentation                           | Uploads and manages authorized shipment documents and related operational records. Cannot view financial data by default.                                                                                |
| Customer support                        | Customer contact history and customer-visible shipment status/documents. Cannot see internal cost, margin, or ledger data by default.                                                                    |
| Finance preparer                        | Prepares customer invoices, vendor bills, payment records, and journal entries; posting/approval can require another finance role.                                                                       |
| Finance approver                        | Reviews/approves or posts authorized financial transactions and views financial reports. Configure separation of duties and approval thresholds with the customer.                                       |
| Customer portal administrator / user    | Can access only the linked forwarding-company customer account. An administrator may manage users for that customer account; neither role can see other customers' data or internal tenant finance.      |
| Auditor / read-only reviewer (optional) | Read-only access to specifically granted operational or financial reports, with access logged.                                                                                                           |

Implement permissions as explicit capabilities, for example `inquiries.assign`, `quotes.create`, `quotes.approve`, `shipments.update`, `documents.share`, `site.publish`, `finance.prepare`, `finance.post`, `reports.pnl`, and `users.manage`. Do not infer access from a user's display name or job title. Audit role changes, quote approvals, document sharing, and financial posting. Set exact approval limits and whether dual approval is required during Phase 0.

## Data model

### Core entity relationship diagram

This is a conceptual starting schema. Confirm required shipment fields and accounting rules with Transbest India before generating migrations.

```mermaid
erDiagram
    TENANT ||--o{ MEMBERSHIP : has
    APP_USER ||--o{ MEMBERSHIP : joins
    TENANT ||--o| PLATFORM_SUBSCRIPTION : subscribes
    TENANT ||--o{ TENANT_DOMAIN : uses
    TENANT ||--o| SITE_PROFILE : publishes
    SITE_PROFILE ||--o{ SITE_ASSET : features
    TENANT ||--o{ INQUIRY : receives
    SITE_PROFILE ||--o{ INQUIRY : originates
    CUSTOMER o|--o{ INQUIRY : identified_as
    INQUIRY o|--o{ QUOTE : converts_to
    TENANT ||--o{ CUSTOMER : owns
    TENANT ||--o{ CARRIER : owns
    TENANT ||--o{ CUSTOMER_PORTAL_MEMBERSHIP : grants
    APP_USER ||--o{ CUSTOMER_PORTAL_MEMBERSHIP : signs_in
    CUSTOMER ||--o{ CUSTOMER_PORTAL_MEMBERSHIP : authorizes
    CUSTOMER ||--o{ QUOTE : requests
    TENANT ||--o{ QUOTE : creates
    QUOTE ||--|{ QUOTE_LINE : contains
    QUOTE ||--o| SHIPMENT : converts_to
    TENANT ||--o{ SHIPMENT : owns
    CUSTOMER ||--o{ SHIPMENT : books
    SHIPMENT ||--o{ SHIPMENT_LEG : routes
    CARRIER o|--o{ SHIPMENT_LEG : transports
    TENANT ||--o{ OCEAN_BOOKING : books
    OCEAN_BOOKING ||--o{ BOOKING_SHIPMENT : includes
    SHIPMENT ||--o{ BOOKING_SHIPMENT : booked_as
    OCEAN_BOOKING ||--o{ CONTAINER : loads
    OCEAN_BOOKING ||--o| LCL_CONSOLIDATION : may_be
    LCL_CONSOLIDATION ||--o{ CONSOLIDATION_SHIPMENT : groups
    SHIPMENT ||--o{ CONSOLIDATION_SHIPMENT : consolidated_as
    SHIPMENT ||--o{ CARGO_ITEM : describes
    OCEAN_BOOKING ||--o{ BILL_OF_LADING : master_document
    SHIPMENT ||--o{ BILL_OF_LADING : house_document
    SHIPMENT ||--o| CUSTOMS_CLEARANCE : requests
    SHIPMENT ||--o{ MILESTONE : tracks
    APP_USER o|--o{ MILESTONE : records
    SHIPMENT ||--o{ DOCUMENT : stores
    SHIPMENT ||--o{ CHARGE : incurs
    SHIPMENT ||--o{ FINANCIAL_DOCUMENT : bills
    TENANT ||--o{ FINANCIAL_DOCUMENT : issues_or_receives
    CUSTOMER o|--o{ FINANCIAL_DOCUMENT : billed_to
    CARRIER o|--o{ FINANCIAL_DOCUMENT : billed_by
    FINANCIAL_DOCUMENT ||--|{ FINANCIAL_DOCUMENT_LINE : contains
    TENANT ||--o{ PAYMENT : records
    PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
    FINANCIAL_DOCUMENT ||--o{ PAYMENT_ALLOCATION : settled_by
    TENANT ||--o{ ACCOUNT : defines
    TENANT ||--o{ JOURNAL_ENTRY : posts
    JOURNAL_ENTRY ||--|{ JOURNAL_LINE : contains
    ACCOUNT ||--o{ JOURNAL_LINE : classifies
    SHIPMENT o|--o{ JOURNAL_ENTRY : attributes_to
    TENANT ||--o{ AUDIT_EVENT : records
```

### Business data flow

```mermaid
flowchart LR
    VISITOR[Public visitor] --> FORM[Inquiry or quote-request form]
    FORM --> INQUIRY[Tenant-scoped inquiry record]
    INQUIRY --> INBOX[Staff inquiry inbox and notification]
    INBOX --> QUOTE[Staff prepares and sends quote]
    QUOTE -->|accepted| SHIPMENT[Shipment/job]
    SHIPMENT --> EVENTS[Staff or carrier milestone updates]
    SHIPMENT --> DOCS[Private shipment documents]
    SHIPMENT --> CHARGES[Buy/sell charges]
    CHARGES --> BILLING[Customer invoices and vendor bills]
    BILLING --> PAYMENTS[Payment and allocation]
    BILLING --> LEDGER[Balanced journal entries]
    PAYMENTS --> LEDGER
    LEDGER --> PL[Ledger-backed company P&L]
    CHARGES --> MARGIN[Shipment margin report]
    EVENTS --> PORTAL[Authorized customer tracking view]
    DOCS --> PORTAL
    QUOTE --> PORTAL
```

An inquiry and a quote request can use the same `inquiries` table with a `type` field. A staff user can link an inquiry to a customer and create a quote; accepting the quote creates a shipment while retaining a traceable link to the original request.

### Core tables and important fields

- **Tenant and identity:** `tenants`, `app_users`, `memberships`, and role/permission definitions. Membership is the link between a person and a forwarding company.
- **Tenant domains:** `tenant_domains` for verified custom hostnames, including hostname purpose (`public_site` or optional `app`), verification status, and certificate lifecycle status. The tenant's platform slug supplies its default URL.
- **Public microsite:** `site_profiles` for editable company name, logo, photos, services, contact details, and publish status; `site_assets` for approved public images. Render a standard template rather than storing arbitrary tenant-supplied executable markup.
- **Inbound sales:** `inquiries` for general questions and quote requests, with tenant, source site, contact details, request type, status, assigned staff member, and timestamps. Do not collect unnecessary sensitive data on public forms.
- **Platform billing:** `platform_subscriptions` and platform invoices for SaaS plans, separated from tenant freight invoices and tenant ledgers.
- **Business contacts and portal access:** `customers`, `carriers`, reusable `addresses`/contacts, and `customer_portal_memberships`. Keep SaaS tenants distinct from the forwarding companies' own customers and their portal users.
- **Commercial:** `quotes`, `quote_lines`, and quote status/history. Accepted quotes can convert to a shipment without losing the accepted commercial snapshot.
- **Shared shipment core:** `shipments` represent customer jobs; `shipment_legs` carry a mode (`ocean`, later `air`/`road`), `shipment_parties`, `milestones`, and `documents`. Keep common fields here and put mode-specific data in related records.
- **Ocean bookings:** `ocean_bookings` store carrier, vessel/voyage, ports, cutoffs, schedules, and booking status. `booking_shipments` joins bookings to customer jobs so one job can be split across bookings and a booking can contain multiple jobs where applicable.
- **FCL:** `containers` belong to an ocean booking and record container number, size/type, seal, and relevant cargo weights. A shipment can use multiple containers.
- **LCL:** `lcl_consolidations` group customer shipments; `consolidation_shipments` records each shipment's cargo and allocation basis. A consolidation may be arranged by Transbest or a partner. Capture the agreed allocation basis for shared charges rather than assuming one.
- **Cargo and bills of lading:** `cargo_items` store package count/type, weight, volume/dimensions, and commodity details required by the selected workflow. `bills_of_lading` distinguish master and house documents and link to their booking or customer shipment.
- **Customs/CHA service:** `customs_clearances` records per-shipment responsibility (`tenant`, `customer`, or `nominated_broker`), broker/contact details when applicable, requested service, status, required documents, and charges. The first release tracks the workflow; it does not file customs declarations automatically.
- **Milestones and documents:** Milestones record event time, source, visibility, and who/what recorded them. Keep private operational documents separate from customer-visible site assets and control document sharing explicitly.
- **Charges:** `charges` for expected/actual sell or buy amounts, vendor/customer, currency, due/accrual dates, and shipment attribution.
- **Accounts receivable/payable:** `financial_documents` (customer invoice or vendor bill), `financial_document_lines`, and `payments`/allocations. Preserve issued-document snapshots; do not silently rewrite posted documents. A payment allocation supports partial payments and one payment settling multiple documents.
- **Accounting:** `accounts` (chart of accounts), `journal_entries`, and `journal_lines`, plus accounting periods and exchange-rate snapshots as requirements dictate.
- **Governance:** `audit_events`, and later `idempotency_keys`/integration delivery records for reliable external operations.

Use UUID primary keys, UTC timestamps, explicit status fields, database constraints, and soft-archive only where business retention rules allow. Use exact decimal/numeric amounts, never floating point, for money.

### Ocean workflow, pricing, and mode expansion

- Public quote requests should capture direction (import/export), service type (FCL/LCL), origin/destination, cargo summary, target dates, and whether customs clearance is requested. Keep the form short and collect detailed cargo data during staff follow-up.
- Quote lines need a pricing unit and currency. FCL commonly prices by container type; LCL commonly prices by a weight/measure basis plus minimums and surcharges. Transbest must confirm the exact units, rounding, minimums, rate sources, validity periods, and charge catalog before implementation.
- An ocean booking records carrier, vessel/voyage, ports, schedule, cutoffs, and booking status. Milestones should cover the agreed import and export events, with customer visibility controlled separately from internal events.
- A customer shipment/job is not the same as a carrier booking or an LCL consolidation. A booking can link to multiple customer jobs, and a customer job may need multiple bookings. LCL consolidation records group jobs and containers; shared consolidation costs must be allocated to jobs using an agreed, auditable basis.
- Capture whether customs/CHA clearance is requested and who is responsible on each job: Transbest, the customer/requesting party, or a nominated broker. If Transbest performs it, record service status, documents, and charges; otherwise, record the responsible party and any status/documents Transbest needs to coordinate. Automated filing is deferred.
- Keep `shipment_legs` mode-aware. Ocean-specific data belongs in ocean tables; later air can add flights/airports/MAWB/HAWB/chargeable weight, and road can add vehicle/driver/consignment/delivery details without adding a large set of nullable columns to the shared shipment table. A future multimodal job can contain multiple legs with different modes.

### Financial correctness and reporting

- Treat shipment margin and company P&L as related but different reports. Shipment margin summarizes attributed shipment revenue and costs; P&L is derived from posted ledger entries for a date range.
- Use a double-entry ledger. Every posted journal entry must balance (total debits equal total credits); posted entries are immutable and corrected with reversing entries.
- Store transaction currency and amount, tenant functional currency, the applied exchange rate, and the converted amount/rate date for foreign-currency transactions.
- Define revenue/expense recognition dates, cash versus accrual basis, account mapping, fiscal periods, and document numbering with the customer and a qualified accountant before implementing accounting rules.
- Ensure invoices, vendor bills, and payments create or reconcile ledger entries through one auditable posting path. Use idempotency to prevent duplicate postings on retries.
- Attribute booking-level and LCL-consolidation-level buy/sell charges to customer jobs using the agreed allocation rule so shipment margin and P&L are not distorted or duplicated.
- Build P&L from posted income/expense journal lines, with filters such as period and shipment where the source data supports them. Do not calculate company profit as cash received minus cash paid.
- Keep each freight forwarder's operational books separate from the SaaS platform's subscription billing and corporate books. Platform subscription charges must never be posted into a tenant's freight ledger.
- Prioritize shipment margin, P&L, and receivables/payables aging for the first finance release. Add balance sheet, cash-flow, and statutory reports only after validating their requirements and ledger mappings.
- Confirm Indian and any other applicable tax, invoice, retention, and statutory requirements before claiming compliance; this plan does not substitute for accounting or legal advice.

### Tracking and customer data access

- Require customer sign-in and an explicit customer-to-tenant membership for tracking and document access in the first release.
- Return only milestones marked customer-visible; never expose staff notes, internal costs, margin, or finance records through tracking endpoints.
- If public share links are later required, use high-entropy revocable tokens stored hashed, with expiry and a narrowly limited response. Do not use a shipment number or bill-of-lading number as an access secret.
- Treat public inquiries as untrusted input: validate fields, rate-limit submissions, add spam controls, and keep inquiry data tenant-scoped.

### Proposed database relationships for accounting

```mermaid
flowchart LR
    CH[Shipment charges] --> FD[Customer invoices / vendor bills]
    FD --> JE[Journal entry]
    PAY[Payment and allocation] --> JE
    COA[Chart of accounts] --> JL[Journal lines]
    JE --> JL
    JL --> PL[Profit and loss report]
    CH --> SM[Shipment margin report]
```

The diagram shows the intended flow, not a direct one-to-one mapping: a business document or payment may generate multiple journal lines, and all postings must be traceable to their source.

## Frontend plan

### Staff application

- Sign-in and tenant selection (only if a user belongs to multiple tenants).
- Dashboard with operational queues and high-level financial summaries.
- Inquiry inbox with assignment/status, customer and carrier records, quotes, and quote conversion.
- Shipment list with search/filter, then a shipment workspace for overview, route, milestones, parties, documents, charges, and activity.
- Finance area for invoices, vendor bills, payments, chart of accounts, journal review, and P&L, gated by role.
- Tenant settings for members, permissions, currencies, branding, and financial configuration.

### Tenant public microsite

- Render a standard responsive website template from each tenant's published profile; do not build a separate codebase per company.
- Provide a form-based editor for company name, logo, hero/gallery photos, about text, services, and contact details.
- Support preview, publish, and unpublish states. Changes remain drafts until the tenant administrator publishes them.
- Serve the site at the tenant's platform subdomain by default. Optionally connect a verified custom domain to the public site; keep the staff application on its shared SaaS URL unless a separate app hostname is configured.
- Store public website images separately from private shipment documents. Validate file types/size, require alt text where appropriate, and never expose draft or private files publicly.
- Offer inquiry/quote-request fields for ocean import/export and FCL/LCL selection, origin/destination, a brief cargo description, and customs-clearance preference; staff can collect detailed cargo measurements later.

### Customer portal

- Separate customer-facing navigation and authorization.
- Show only that customer's shared quotes, shipments, customer-visible milestones, and documents.
- Provide a shipment timeline and approved document downloads; do not expose internal costs, margin, ledger entries, or staff notes.

Use server-side authorization for every protected action, accessible labels/forms, clear loading/error/empty states, and responsive layouts suitable for operations staff.

## Backend and API plan

Organize the API as modules in one deployable application: identity/tenants, tenant domains and site profiles, inquiries, contacts, quotes/rates, shipments/tracking, ocean bookings/consolidations/cargo/customs coordination, documents, charges, receivables/payables, accounting, reporting, and audit. Keep module boundaries clear, but do not split into separately deployed microservices for the first release.

- Publish versioned REST endpoints under `/api/v1` and an OpenAPI contract.
- Validate inputs at the API boundary and enforce business rules in domain services and PostgreSQL constraints.
- Derive user, tenant, and role context from verified authentication; authorize each read and write.
- Use pagination/filtering for list endpoints and explicit DTOs rather than returning database records directly.
- Use a database transaction for workflows that update operational records and create accounting postings together.
- Use signed, short-lived object-storage URLs for file transfer; record file metadata and access history in PostgreSQL.
- Serve only published microsite profile data publicly; require tenant-admin authorization to edit, upload, preview, or publish site content.
- Add background processing for retryable email/import/integration jobs when those features are introduced.
- Return stable error codes and correlation IDs; never log auth tokens, secrets, or full sensitive documents.

Illustrative endpoint groups (final contracts come from the approved workflows):

- `POST /api/v1/public/inquiries` — submit a validated general inquiry or quote request; tenant is resolved from the verified site host.
- `GET /api/v1/staff/inquiries` — list inquiries for the authenticated staff member's tenant.
- `POST /api/v1/inquiries/{inquiryId}/quotes` — create a quote from an inquiry.
- Quote actions — send, revise, accept, or decline quotes with an audit trail.
- Shipment actions — create jobs from accepted quotes and append customer-visible or internal milestones.
- Ocean operations — create bookings, link shipments, record containers or LCL consolidations, and record customs-clearance responsibility.
- Customer portal reads — return only shipments and documents authorized for the signed-in customer.
- Finance/reporting — record and allocate payments, post balanced journal entries, and query P&L for an authorized period.

Never accept a tenant ID in a request as proof of tenant access. The API obtains tenant context from the verified host and authenticated membership, then applies tenant-level authorization and database scoping.

## Local development and testing plan

The local environment is intended to reproduce the important system boundaries without requiring a public domain or production accounts.

- Run the web app on `http://localhost:3000` and the API on `http://localhost:4000`.
- Run PostgreSQL locally on `localhost:5432` using Docker Compose when available; until then, use Postgres.app on this Mac. The migrations and seed create the demo Transbest tenant, local staff membership, and starter site profile; customer, quote, shipment, customs, and ledger data will be added with their respective modules.
- Add a storage adapter when uploads are implemented: local-only file storage during initial development, then an S3-compatible service such as MinIO locally or managed object storage in production. Keep public site images separate from private shipment documents.
- A development-only staff sign-in and seeded Transbest company-admin account are implemented. The sign-in endpoint is disabled in production; production identity still requires selecting and integrating an OIDC provider. Keep demo credentials in the ignored `.env` file and never use real customer data.
- Run `npm test` for API unit, API/PostgreSQL end-to-end, and web component/page test suites. The API end-to-end runner applies migrations and seeds the separate local `freight_forwarding_test` database, leaving the development database untouched. The current tests cover sign-in, site draft/publish behavior, company-admin authorization, tenant-scoped inquiry access/status changes, and key public/staff UI flows. The initial microsite adapts its layout for narrow screens; physical-device and browser/device-matrix checks remain to be done. CI is not configured yet. Staff conversion from inquiry to quote, FCL/LCL booking and consolidation, shared-cost allocation, customs responsibility, quote-to-shipment, authorized tracking, document permissions, and ledger/P&L tests follow as those modules are implemented.
- Test the default tenant subdomain through a local host mapping only if host-based routing needs validation. Custom-domain DNS and production TLS must be tested in a deployed staging environment, not assumed to work on `localhost`.
- Provide `.env.example`, migration/seed/reset instructions, and one documented command to start dependencies and the app. Keep local secrets in an ignored `.env` file.

## Delivery sequence and quality gates

1. Review and approve the product scope, end-to-end architecture, data model, local test plan, and implementation sequence. Do not write application code before explicit approval.
2. Confirm Transbest India's first workflows, supported mode, user roles, countries/currencies, inquiry fields, tracking access, and financial/reporting rules.
3. Confirm the proposed stack, identity provider, hosting/data-residency approach, whether Docker will be installed, and domain strategy.
4. Scaffold the web app and API, initial PostgreSQL migration and demo-tenant seed, and local setup documentation. Add CI and domain-specific seed data next.
5. Implement tenant identity, membership, permissions, audit events, and tenant-isolation tests before business data.
6. Implement the public microsite editor, inquiry/quote-request capture, staff inbox, and notification flow.
7. Implement customers, quotes, accepted-quote conversion, shipment milestones, private documents, and the authenticated customer portal.
8. Implement charges, invoices/bills, payments, the double-entry ledger, shipment margin, and P&L after accounting rules are reviewed.
9. Pilot with Transbest India, validate finance outputs with its finance owner/accountant, then onboard additional tenants.

Each release should pass unit and integration tests, tenant-isolation tests, and relevant end-to-end workflows. Financial tests must cover balanced postings, reversals, currency conversion, date boundaries, and report totals. Public-form tests must cover validation and rate limits; tracking tests must prove that one customer cannot access another customer's shipments.

## Roadmap

### Phase 0 — Define the first release

- [ ] Identify the primary users and their first-release jobs to be done.
- [ ] Confirm the microsite template, editable fields, and which tenant domain(s) are supported at launch.
- [x] Set the initial direction: ocean imports and exports, with both FCL and LCL.
- [ ] Confirm supported ocean lanes, FCL container types, and LCL weight/measure units, minimums, rounding, and surcharges.
- [ ] Confirm how Transbest and its partners create LCL consolidations and how shared costs/revenue are allocated to customer jobs.
- [ ] Confirm ocean booking cutoffs, vessel/voyage fields, shipment milestones, and required import/export document checklists.
- [ ] Confirm per-shipment customs/CHA responsibility options and what Transbest needs to record when the customer or a nominated broker handles clearance.
- [ ] Confirm whether the initial quote/job needs an Incoterm field and which pickup/delivery services Transbest offers.
- [ ] Define the quote-to-shipment-to-invoice workflow and required fields.
- [ ] Choose initial countries, currencies, and time-zone behavior.
- [ ] Confirm accounting basis, functional currency, fiscal periods, and P&L expectations with Transbest India's finance owner and accountant.
- [ ] Agree on MVP success criteria with prospective users.

**Exit criteria:** The first-release workflow, supported shipment type, financial rules, and MVP acceptance criteria are documented.

### Phase 1 — Platform foundation

- [x] Select and scaffold the frontend/API frameworks, database, and hybrid tenant-database strategy.
- [ ] Select hosting/data residency and file storage.
- [x] Scaffold the initial web/API apps and establish local development instructions.
- [x] Add the initial database migration, demo tenant seed, and focused API tests.
- [x] Add baseline API unit/end-to-end and web component/page tests with one root `npm test` command.
- [ ] **Backlog:** Set up GitHub Actions CI, publish JUnit/test reports as
      run artifacts, retain failure history, and expand automated coverage with
      every business module.
- [x] Add local-development staff sign-in, tenant membership, and an initial company-admin role.
- [ ] Select and integrate production OIDC authentication, user administration, and granular role permissions.
- [ ] Enforce and test tenant isolation.
- [ ] Add an audit trail for important business changes.

**Exit criteria:** Users can securely sign in to an organization, and automated checks run for changes.

## Test policy for remaining development

Add focused tests in the same change as each feature; do not defer tests until
the end of a phase. For each new module, cover its business rules and invalid
inputs with unit tests, persistence/API behavior and authorization with
end-to-end tests, and important user interactions with web tests. Include
positive, validation/error, role/permission, and cross-tenant cases where they
apply. Run the relevant suite while developing. Before marking a roadmap item
complete, run `npm test`, `npm run build`, and `npm run lint`. Keep all
end-to-end test data in the isolated local test database.

The test runner currently prints results to the terminal. CI, retained reports,
and historical failure tracking are explicitly deferred backlog items.

### Phase 2 — Public microsite and inquiry capture

- [ ] Provision a tenant, initial administrator, default platform subdomain, and starter microsite.
- [x] Build the initial public website preview and inquiry form using clearly marked demo content.
- [x] Add responsive styling for mobile-sized viewports.
- [ ] Validate the website on physical iOS and Android devices and the supported browser matrix.
- [x] Build a tenant editor for company name, services, copy, and contact details. Logo and photo uploads remain unimplemented.
- [x] Add draft/publish controls and ensure unpublished content is not public. An in-editor visual preview remains unimplemented.
- [ ] Allow a tenant to verify and connect a custom domain to its public microsite; retain the platform URL as a fallback.
- [x] Add a local Transbest general inquiry form and persist validated inquiries for its seeded tenant.
- [ ] Add quote-request forms and resolve tenants from verified public hosts.
- [x] Show inquiries in a tenant-scoped staff inbox and allow staff to update inquiry status. Assignment and notifications remain unimplemented.
- [ ] Add spam controls, rate limits, privacy-conscious field collection, and inquiry status/assignment.
- [ ] Add tests for quote-request validation, verified-host tenant routing,
      form abuse controls, and inbox assignment/notifications as those features
      are implemented.

**Exit criteria:** A tenant administrator can publish and update the public microsite, and a visitor's inquiry is saved to the correct tenant and visible to authorized staff.

### Phase 3 — Quotes, shipments, tracking, and customer access

- [x] Create and list tenant-scoped customer records. Editing/deletion and carrier records remain.
- [x] Link an inquiry to an existing customer or create and link a customer from the inquiry while preserving inquiry history.
- [x] Create manual quotes and quotes from provider offers; preview customer email, mark sent in demo mode without delivery, or send via configured SMTP.
- [x] Keep Send email visible when SMTP is missing; clearly report that no email was sent, allow a demo-sent quote (including a demo-accepted quote) to be delivered later, and preserve its status if delivery fails.
- [x] Compare tenant-scoped provider offers and calculate sell prices using a percentage markup on the selected buy cost.
- [x] Keep provider names, buy costs, and markup internal; retain the selected offer and buy-side snapshot for staff.
- [x] Validate email preview, demo-sent tracking without SMTP delivery, SMTP success/failure, markup arithmetic, and customer-email buy-side privacy.
- [x] Calculate quote line totals and manually entered tax rates in the quote currency.
- [x] Link customer-linked inquiries to manual quotes while preserving inquiry history.
- [x] Convert an accepted quote into a tenant-scoped shipment/job and list shipment jobs for staff.
- [ ] Track shipment parties, references, routing, dates, and customer-visible/internal status milestones.
- [ ] Implement ocean bookings with vessel/voyage, ports, schedules, and cutoffs for import and export.
- [ ] Support FCL container types and one-or-more-container bookings.
- [ ] Support LCL consolidations arranged by Transbest or partners, linking multiple customer jobs and containers.
- [ ] Record cargo pieces, package types, weights, volumes/dimensions, and required commodity details.
- [ ] Record master/house bill-of-lading references and the agreed ocean document checklist.
- [ ] Record per-shipment customs/CHA responsibility and any requested Transbest service, partner, status, documents, and charges.
- [ ] Allocate LCL consolidation costs to customer jobs using the agreed rule and test allocation accuracy.
- [ ] Upload, view, and organize shipment documents.
- [ ] Add customer portal access with customer-specific membership and customer-visible milestones.
- [x] Test customer and inquiry tenant isolation, manual quote calculations, quote status transitions, and inquiry-history preservation.
- [x] Test accepted-quote conversion, idempotent retries, quote snapshot retention, and tenant isolation.
- [x] Test inquiry-to-quote-to-shipment conversion and shipment tenant isolation.
- [ ] Test customer access boundaries when customer portal access is implemented.
- [ ] Add focused API, UI, and end-to-end tests for shipment operations,
      customs responsibility, document visibility, and customer-specific
      tenant authorization.

**Implemented quote slice:** Staff can create manual quotes or compare multiple
tenant-scoped provider offers and create a customer quote with a percentage
markup on the selected offer's buy total. The quote uses that offer's currency
(no currency conversion in this version) and retains the selected offer, buy
cost, and markup for internal staff use. Staff can preview the customer email
and mark a quote sent in demo mode without sending mail; the quote records that
it was not delivered. When SMTP is configured, staff can send the previewed
sell-side message. Provider name, buy cost, and markup are excluded from the
email. Manual quotes support USD or INR, line-item totals, a 30-day default
validity, and optional terms. Send email stays visible without SMTP and clearly
reports that no email was sent; a quote marked sent for the demo can still be
delivered later, including after demo acceptance. Successful delivery updates
the delivery mode, and failed delivery preserves the existing status.
Staff-entered tax labels and rates calculate tax
on the quote subtotal; this is not an automatic GST/tax rules engine, so
finance staff must confirm rates. Emailed or explicitly demo-marked quotes can
be recorded accepted or declined. A staff member can convert an accepted quote
once to a tenant-scoped shipment job, which retains the quote and
customer/inquiry links. Shipment routing, bookings, milestones, and documents
are not part of this initial conversion.

**Next tests:** Add focused tests as ocean routing, bookings, milestones,
documents, and customer access are implemented. Use the isolated
`freight_forwarding_test` database.

**Exit criteria:** Staff can turn an inquiry into an accepted quote and shipment, manage import/export FCL/LCL bookings and consolidations, track customs responsibility, update milestones, allocate shared charges, and safely share the permitted status and documents with the correct customer.

### Phase 4 — Finance and reporting

- [ ] Define the chart of accounts and posting rules for the agreed first-release scope.
- [ ] Record receivables, payables, payments, and shipment-attributed charges.
- [ ] Post balanced, auditable double-entry journal entries; correct posted entries with reversals.
- [ ] Produce a P&L from posted revenue and expense entries for a selected period.
- [ ] Display shipment margin separately from company-wide P&L.
- [ ] Support the agreed currency-conversion and reporting-date rules.
- [ ] Test financial invariants, role permissions, and tenant data isolation.
- [ ] Add report-level tests against accountant-reviewed sample transactions
      and expected shipment-margin/P&L results.

**Exit criteria:** Finance can verify shipment margin and ledger-backed P&L against accountant-reviewed examples; customers and operations users cannot access financial data outside their permissions.

### Phase 5 — Integrations and SaaS onboarding

- [ ] Add useful email notifications for shipment events.
- [ ] Support practical import/export for operational data.
- [ ] Evaluate carrier tracking and accounting integrations based on pilot feedback.
- [ ] Add SaaS tenant subscription plans and billing separately from each tenant's freight-forwarding ledger.
- [ ] Make integration operations safe to retry and observable.
- [ ] Test integration retries, failed/partial responses, idempotency, and
      tenant boundaries.

**Exit criteria:** The integrations selected for the pilot have documented behavior, error handling, and tests.

### Phase 6 — Pilot and launch readiness

- [ ] Run a pilot with a small group of freight-forwarding users.
- [ ] Prioritize and fix issues found in real workflows.
- [ ] Verify backups and a recovery procedure.
- [ ] Add production monitoring and error reporting.
- [ ] Review security, permissions, performance, and accessibility.
- [ ] Document deployment, support, and operational procedures.
- [ ] Run the complete automated suite and record manual/browser/device checks
      for pilot acceptance.

**Exit criteria:** Pilot users can complete the MVP workflow reliably, and the service has a tested operational recovery path.

### Post-MVP backlog — Lower priority

These are valid freight-forwarding needs, but they should not delay the first complete ocean workflow. Reprioritize them after Transbest validates the MVP; some may become launch blockers if its actual process requires them.

- [ ] **Low priority:** Add structured exception cases for quote amendments/cancellations, booking changes and rollovers, customs holds, delays, partial or short cargo, damage, and claims, with owners, statuses, history, and related documents.
- [ ] **Low priority:** Add advanced task management with dependencies, due dates, reminders, escalations, and service-level tracking beyond basic inquiry/shipment assignment.
- [ ] **Low priority:** Expand cargo-specific fields and rules for dangerous goods, reefer, oversized cargo, specialized certificates, and other commodity-specific cases.
- [ ] **Low priority:** Automate workflow, responsibility, and charge rules based on Incoterms after the initial service scope is validated.
- [ ] **Low priority:** Add advanced rate management such as reusable lane tariffs, bulk rate imports, automated surcharge updates, and approval workflows; retain basic FCL/LCL quote pricing in the MVP.
- [ ] **Low priority:** Add finance edge cases such as deposits, supplier prepayments, refunds, credit/debit notes, and more complex accrual/reconciliation workflows after the base ledger and P&L are validated.
- [ ] **Low priority:** Plan and test bulk migration of existing customer, rate, shipment, and finance data from Transbest's current spreadsheets or system before large-scale onboarding.
- [ ] **Low priority:** Add OCR/data extraction from uploaded scans and additional office document formats if Transbest confirms the need; keep PDF and common image uploads in the MVP.

## MVP completion criteria

The MVP is ready for pilot when a tenant administrator can publish and update a branded microsite, public visitors can submit inquiries/quote requests, staff can convert an accepted quote into an import/export FCL/LCL job, manage bookings/containers or consolidations and per-job customs responsibility, update milestones, allocate shared charges, and finance can verify shipment margin plus a ledger-backed P&L. Authorized customers must be able to view only their shared tracking and documents.

## Open decisions

- Confirmed initial mode/scope: ocean import/export and FCL/LCL; road and air are future extensions.
- Automated ocean rate basis, container catalog, lanes, surcharges, minimums, and rounding rules.
- LCL consolidation booking process, partner workflow, and shared-cost allocation basis.
- Ocean-specific milestones, cutoffs, required documents, and master/house bill-of-lading practices.
- Customs/CHA service scope, responsible-party choices, broker details, and charge/document workflow per shipment.
- Whether initial quotes/jobs need Incoterms and which pickup/delivery services are offered.
- Public microsite fields/template and custom-domain launch policy.
- Required inquiry and quote-request fields, staff assignment, and response workflow.
- Customer tracking access model (authenticated portal is the proposal; secure share links remain a later option).
- Initial operating countries and time zones. The first manual quote form supports USD or INR, one currency per quote.
- Confirmation of proposed application stack, database, hosting, and file storage.
- Authentication provider and local development sign-in strategy.
- Local Docker availability and exact local dependency versions.
- Exact quote/finance approval thresholds and whether finance preparation and approval must be separate in the first release.
- Accountant-approved tax applicability/rates for each service and route. Quote tax lines currently use staff-entered labels/rates; automatic GST/tax classification is not implemented.
- Accounting basis, functional currency, chart of accounts, tax scope, and statutory reporting obligations.
- Pilot users and measurable success criteria.

## Scope and approval status

The user approved the local foundation and Transbest public website using the
proposed stack and hybrid tenant database strategy. The local foundation,
development-only staff authentication, tenant-scoped website editor, and
inquiry inbox are implemented. Continue with the next roadmap phases; keep
ocean booking, shipment operations, customs workflows, and accounting behind
the roadmap until their remaining business rules are validated.
