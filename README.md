# Cloudflare Admin Panel

A premium, bespoke Admin Panel built entirely on the Cloudflare Edge ecosystem.

## 🚀 Tech Stack
- **Frontend**: Astro (SSR), React, Tailwind CSS
- **Database**: Cloudflare D1 (Serverless SQLite)
- **ORM**: Drizzle ORM
- **CRM/Backend Source of Truth**: Attio (Headless CRM) via Webhooks
- **Hosting**: Cloudflare Pages / Workers

---

## 📈 Progress Tracker

### Phase 1: Foundation & Architecture (✅ Complete)
- [x] Scaffold Astro project with React and Tailwind
- [x] Build premium UI shell with dark sidebar and navigation
- [x] Build Dashboard Snapshot (Stat cards, data tables, monitoring UI)
- [x] Setup Cloudflare D1 local database and generate Drizzle schema
- [x] Link local Astro SSR to local D1 instance (via `wrangler.jsonc`)
- [x] Wire frontend Dashboard to read directly from local D1 database

### Phase 2: CRM Syncing & Webhooks (🟡 In Progress)
- [x] Define hybrid D1 Schema (`clients`, `projects`, `invoices`, `crm_sync_log`)
- [x] Write Attio Webhook Receiver logic (`src/pages/api/webhooks/attio.ts`)
- [ ] Create an Attio workspace and generate a Developer API Key
- [ ] Connect the Webhook to Cloudflare URL and test data syncing
- [ ] Build UI to visualize CRM sync logs (optional, for admin debugging)

### Phase 3: System Monitoring & Billing (⏳ Pending)
- [ ] Configure a Cloudflare Worker to pull external Server Stats
- [ ] Stream real-time telemetry via WebSockets to Astro/React dashboard
- [ ] Configure Cloudflare Cron Triggers to aggregate AI API usage (OpenAI, Anthropic)
- [ ] Wire up Tremor / Recharts to display interactive monitoring graphs on the dashboard

### Phase 4: Authentication & Payments (⏳ Pending)
- [ ] Integrate Auth (Clerk or Auth.js) to lock down the admin panel
- [ ] Integrate Stripe to manage billing/invoice generation
- [ ] Build Stripe Webhook receiver to automatically mark D1 Invoices as 'Paid'

## 🛠 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev

# 3. Apply D1 Database Migrations locally
npx wrangler d1 migrations apply admin-panel-db --local
```
