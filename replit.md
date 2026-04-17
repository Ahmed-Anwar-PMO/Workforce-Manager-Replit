# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## WFM Planner Application

### Purpose
Enterprise Workforce Management (WFM) web application for global customer support teams.

### Architecture
- `artifacts/wfm-planner` — React + Vite frontend (port auto-assigned)
- `artifacts/api-server` — Express API server (port 8080)
- `lib/api-spec` — OpenAPI spec + Orval codegen config
- `lib/api-zod` — Generated Zod schemas from OpenAPI
- `lib/api-client-react` — Generated React Query hooks from OpenAPI
- `lib/db` — Drizzle ORM schema + DB client

### Database Tables
- `plans` — Top-level workforce planning models
- `queues` — Channel/queue definitions (voice, chat, email) with SLA targets
- `agents` — Agent profiles with skills, channels, employment type
- `shrinkage` — Shrinkage percentages (PTO, sick, training, breaks, etc.)
- `forecast_intervals` — Volume forecasts by queue/date/interval
- `scenarios` — What-if scenario configurations (multipliers, FTE adjustments)
- `rosters` — Roster records linking agents to date ranges
- `roster_entries` — Individual shift assignments per agent

### API Routes (all under `/api/`)
- `GET/POST /plans` — List and create plans
- `GET/PUT/DELETE /plans/:planId` — Plan CRUD
- `GET/POST /plans/:planId/queues` — Queue management
- `GET/POST /plans/:planId/agents` — Agent management
- `GET/PUT /plans/:planId/shrinkage` — Shrinkage model
- `GET/POST /plans/:planId/forecast-intervals` — Forecast data
- `GET/POST /plans/:planId/scenarios` — Scenario management
- `GET /plans/:planId/staffing` — Erlang C staffing calculations
- `GET/POST /plans/:planId/rosters` — Roster generation
- `GET /plans/:planId/dashboard` — Operations dashboard
- `GET /plans/:planId/coverage-gaps` — Gap analysis
- `GET /plans/:planId/backlog-recovery` — Backlog burndown plan

### Frontend Pages
- `/` — Home page (plan list)
- `/plans/new` — 10-step setup wizard
- `/plans/:id` — Operations dashboard
- `/plans/:id/queues` — Queue management
- `/plans/:id/agents` — Agent roster
- `/plans/:id/demand` — Demand & forecast
- `/plans/:id/shrinkage` — Shrinkage modeling
- `/plans/:id/staffing` — Erlang C staffing requirements
- `/plans/:id/rosters` — Roster generation & view
- `/plans/:id/gaps` — Coverage gap analysis
- `/plans/:id/backlog` — Backlog recovery planning
- `/plans/:id/scenarios` — Scenario comparison

### WFM Calculations (lib: `artifacts/api-server/src/lib/staffing.ts`)
- **Erlang C** — For real-time channels (voice, chat) with SLA target
- **Chat concurrency** — Adjusted FTE using concurrent session ratio
- **Workload-based** — For async channels (email) using tickets/hour
- **Shrinkage grossing** — Net→gross FTE conversion
- **SLA risk** — Green/yellow/red classification based on coverage %

### Sample Data
Seeded with:
- 1 plan: "Global Support Q2 2026" for Acme Corp
- 6 queues across EMEA, AMER, APAC (voice, chat, email)
- 30 agents across 3 regions with realistic skills and timezones
- 1 shrinkage model (40% total)
- 5 scenarios (Base, Summer Peak, Q4 Spike, Hiring Delay, BPO Surge)
- 375 forecast intervals across 5 days
