# Admin Panel

Multi-agent orchestrated admin panel for managing clients, invoicing, work orders, and system monitoring. Built as a full-stack Cloudflare Workers application with real-time dashboard capabilities.

**Live:** [admin-panel.bachancellor.workers.dev](https://admin-panel.bachancellor.workers.dev)

---

## Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | [Astro 7](https://astro.build) |
| **UI** | [React 19](https://react.dev) + [Tailwind CSS 4](https://tailwindcss.com) |
| **Runtime** | [Cloudflare Workers](https://workers.cloudflare.com) |
| **Database** | [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite) |
| **ORM** | [Drizzle ORM](https://orm.drizzle.team) |
| **Auth** | [Clerk](https://clerk.com) (Astro v4 integration) |
| **Build** | Vite 8 / Rolldown |
| **Deployment** | Wrangler CLI |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Cloudflare Worker               │
│                                                  │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐ │
│  │  Astro SSR │  │  Clerk    │  │  Drizzle ORM  │ │
│  │  (server)  │  │  Auth     │  │  → D1 (SQLite)│ │
│  └──────────┘  └──────────┘  └───────────────┘ │
│                                                  │
│  ┌──────────────────────────────────────────┐   │
│  │  React Islands (client:load)              │   │
│  │  InvoiceManager · WorkOrderBoard · Charts │   │
│  └──────────────────────────────────────────┘   │
│                                                  │
│  Bindings: DB · SESSION (KV) · IMAGES · ASSETS  │
└─────────────────────────────────────────────────┘
```

- **Astro** handles SSR, routing, and page layouts
- **React components** hydrate on the client for interactive features (drag-and-drop, forms, real-time filters)
- **Clerk middleware** protects all routes — unauthenticated users are redirected to `/sign-in`
- **D1** serves as the primary database with Drizzle ORM for type-safe queries
- **Cloudflare KV** stores session data

---

## Features

### Dashboard (`/`)
- Overview cards: total revenue, pending invoices, active projects, active clients
- Billing breakdown by service (OpenAI, Anthropic, infrastructure)
- Recent invoices list

### Clients & Projects (`/clients`)
- Client list with project counts
- Project tracking with status and progress bars

### Invoices (`/invoices`)
- Kanban board: Pending → Overdue → Paid
- Create invoices with client selector, amount, due date
- Drag-and-drop status changes
- PDF generation with custom template (react-pdf)
- Email send integration stub

### Issue Tracker (`/work-orders`)
- GitHub/Linear-style ticketing system
- **List view** with search, status tabs (Open / In Progress / Resolved / Closed)
- **Filters** by status, priority, labels
- **Labels:** bug, feature, docs, infrastructure, billing, security, enhancement, question
- **Priority levels:** low, medium, high, critical
- **Detail view** with:
  - Markdown-friendly description
  - Comment threads
  - Activity timeline (status changes, assignments, priority changes)
  - Inline status/priority/assignee editing
  - Close/reopen workflow

### System Monitoring (`/monitoring`)
- System metrics fetched from API
- Service health indicators

### AI & Billing (`/billing`)
- Billing dashboard for AI service costs
- Usage tracking per service

---

## Database Schema

```
clients
├── id (text, PK)
├── name, email
├── attioRecordId
└── createdAt

projects
├── id (text, PK)
├── clientId → clients.id
├── name, status, progress
└── createdAt

invoices
├── id (text, PK) — e.g. INV-2026-042
├── clientId → clients.id
├── amount, taxRate, lineItems (JSON)
├── status, issuedAt, dueDate
└──

work_orders
├── id (integer, PK, auto)
├── title, description
├── status (open | in_progress | resolved | closed)
├── priority (low | medium | high | critical)
├── labels (JSON array)
├── clientId → clients.id
├── assignedTo, createdBy
└── createdAt, updatedAt, closedAt

work_order_comments
├── id (integer, PK, auto)
├── workOrderId → work_orders.id
├── author, body
└── createdAt

work_order_activity
├── id (integer, PK, auto)
├── workOrderId → work_orders.id
├── actor, action, detail
└── createdAt

billing_usage
├── serviceName, cost, recordedAt

crm_sync_log
├── direction, source, entityType
├── recordId, status, error, meta
└── createdAt

sync_cursors
├── source, entityType, cursor
└── updatedAt
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Cloudflare account with D1 enabled
- Clerk account with publishable key

### Environment Variables

Create `.dev.vars`:

```
PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### Setup

```bash
# Install dependencies
npm install

# Run D1 migrations locally
npx wrangler d1 execute admin-panel-db --local --file=drizzle/0001_work_orders.sql
npx wrangler d1 execute admin-panel-db --local --file=drizzle/0002_ticketing_v2.sql

# Start dev server
npm run dev
```

### Deploy

```bash
# Set production secrets
npx wrangler secret put CLERK_SECRET_KEY
npx wrangler secret put PUBLIC_CLERK_PUBLISHABLE_KEY

# Run remote migrations
npx wrangler d1 execute admin-panel-db --remote --file=drizzle/0001_work_orders.sql
npx wrangler d1 execute admin-panel-db --remote --file=drizzle/0002_ticketing_v2.sql

# Build and deploy
npm run build && npx wrangler deploy
```

---

## Project Structure

```
src/
├── components/
│   └── react/
│       ├── ClientList.tsx          # Client list with project counts
│       ├── InvoiceManager.tsx      # Invoice kanban + create modal
│       ├── InvoicePreview.tsx      # PDF preview wrapper
│       ├── InvoiceTemplate.tsx     # react-pdf invoice template
│       ├── InvoicePortal.tsx       # Invoice portal view
│       ├── SystemMetrics.tsx       # System monitoring charts
│       └── WorkOrderBoard.tsx      # Issue tracker (list + detail + create)
├── db/
│   ├── client.ts                   # Drizzle D1 helper
│   └── schema.ts                   # All table definitions
├── layouts/
│   └── Layout.astro                # Sidebar nav + header + Clerk UserButton
├── pages/
│   ├── index.astro                 # Dashboard
│   ├── clients.astro               # Clients & Projects
│   ├── invoices.astro              # Invoices
│   ├── billing.astro               # AI & Billing
│   ├── monitoring.astro            # System Monitoring
│   ├── work-orders.astro           # Issue Tracker
│   ├── sign-in.astro               # Clerk sign-in
│   ├── colors.astro                # Color reference
│   ├── api/
│   │   ├── invoices.ts             # Invoice CRUD
│   │   ├── invoices/
│   │   │   ├── index.ts            # Invoice list
│   │   │   ├── update.ts           # Invoice status update
│   │   │   ├── delete.ts           # Invoice delete
│   │   │   └── send.ts             # Invoice email send
│   │   ├── metrics.ts              # Dashboard metrics
│   │   └── work-orders/
│   │       ├── .ts                 # Work order CRUD + search/filter
│   │       └── [id].ts             # Work order detail + comments + activity
├── middleware.ts                    # Clerk auth middleware
└── styles/
    └── global.css                  # Tailwind imports
drizzle/
├── 0000_hard_red_wolf.sql          # Initial migration
├── 0001_work_orders.sql            # Work orders v1
└── 0002_ticketing_v2.sql           # Issue tracker v2
```

---

## Known Issues

- **Route collision:** `/api/invoices` is defined in both `src/pages/api/invoices/index.ts` and `src/pages/api/invoices.ts` — one should be removed
- **Chunk size warning:** Server bundle exceeds 500kB — should code-split with dynamic imports
- **Deprecated Vite config:** `optimizeDeps.esbuildOptions` should be migrated to `optimizeDeps.rolldownOptions`
- **No seed data:** Database is empty on fresh deploy — records must be created through the UI

---

## License

Private — not for distribution.
