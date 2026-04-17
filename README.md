# Support WFM Planner

Enterprise Workforce Management (WFM) web application for global customer support teams. Plan capacity, model shrinkage, calculate Erlang C staffing requirements, generate rosters, and analyze coverage gaps and backlog recovery — all in a dense, ops-cockpit UI.

## Features

- **10-step plan setup wizard** — Company, regions, languages, channels, SLAs, shrinkage, scenarios
- **Queue & channel management** — Voice, chat, email with SLA targets, AHT, chat concurrency
- **Agent roster** — Skills, channels, employment types, regions, timezones, costs
- **Demand forecasting** — Per-queue interval-level volume forecasts
- **Shrinkage modeling** — PTO, sick, training, breaks, attrition, etc.
- **Erlang C staffing** — Real-time + async + chat-concurrency-adjusted FTE calculations
- **Roster generation** — Auto-generate shift entries from agent + demand data
- **Coverage gap analysis** — Interval-level RED/YELLOW/OK risk classification
- **Backlog recovery** — Age-bucketed backlog burndown plans with overtime/BPO surge recommendations
- **Scenario comparison** — What-if planning (peak season, hiring delays, BPO surges)

## Tech Stack

- **Monorepo**: pnpm workspaces
- **Language**: TypeScript 5.9
- **Frontend**: React + Vite, TanStack Query, Wouter, Tailwind CSS, shadcn/ui
- **Backend**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **API**: OpenAPI spec + Orval codegen → Zod schemas + React Query hooks
- **Build**: esbuild
- **Node**: 24

## Project Structure

```
.
├── artifacts/
│   ├── api-server/      # Express API (port 8080)
│   ├── wfm-planner/     # React + Vite frontend
│   └── mockup-sandbox/  # Component preview server
└── lib/
    ├── api-spec/        # OpenAPI spec + Orval codegen config
    ├── api-zod/         # Generated Zod schemas
    ├── api-client-react/# Generated React Query hooks
    └── db/              # Drizzle schema + DB client
```

## Setup

### Prerequisites

- Node.js 24
- pnpm 9+
- PostgreSQL database (local or hosted)

### Installation

```bash
# Install all workspace dependencies
pnpm install

# Set required environment variables (see below)
export DATABASE_URL="postgresql://user:pass@host:5432/dbname"
export SESSION_SECRET="your-random-secret-string"

# Push schema to your database
pnpm --filter @workspace/db run push

# (Optional) Regenerate API client + Zod schemas if you change the OpenAPI spec
pnpm --filter @workspace/api-spec run codegen
```

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Random string for session signing |
| `PORT` | No | Service port (auto-assigned per artifact) |

### Running Locally

In separate terminals:

```bash
# API server (port 8080)
pnpm --filter @workspace/api-server run dev

# Frontend (Vite dev server)
pnpm --filter @workspace/wfm-planner run dev
```

Or start everything from the root:

```bash
pnpm dev
```

## Key Commands

| Command | Description |
|---|---|
| `pnpm run typecheck` | Typecheck all packages |
| `pnpm run build` | Typecheck + build all packages |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API client from OpenAPI spec |
| `pnpm --filter @workspace/db run push` | Push DB schema (dev) |
| `pnpm --filter @workspace/api-server run dev` | Run API server |
| `pnpm --filter @workspace/wfm-planner run dev` | Run frontend |

## Database Schema

| Table | Purpose |
|---|---|
| `plans` | Top-level workforce planning models |
| `queues` | Channel/queue definitions with SLA targets |
| `agents` | Agent profiles (skills, channels, employment) |
| `shrinkage` | Shrinkage percentages |
| `forecast_intervals` | Volume forecasts per queue/date/interval |
| `scenarios` | What-if scenario configurations |
| `rosters` | Roster records (date range + status) |
| `roster_entries` | Individual shift assignments |

## API Endpoints

All routes prefixed with `/api/`:

- `GET/POST /plans` — List/create plans
- `GET/PUT/DELETE /plans/:planId` — Plan CRUD
- `GET/POST /plans/:planId/queues` — Queue management
- `GET/POST /plans/:planId/agents` — Agent management
- `GET/PUT /plans/:planId/shrinkage` — Shrinkage model
- `GET/POST /plans/:planId/forecast-intervals` — Forecast data
- `GET/POST /plans/:planId/scenarios` — Scenarios
- `GET /plans/:planId/staffing` — Erlang C staffing
- `GET/POST /plans/:planId/rosters` — Roster generation
- `GET /plans/:planId/dashboard` — Operations dashboard
- `GET /plans/:planId/coverage-gaps` — Gap analysis
- `GET /plans/:planId/backlog-recovery` — Backlog burndown plan

## WFM Calculations

Located in `artifacts/api-server/src/lib/staffing.ts`:

- **Erlang C** — For real-time channels (voice, chat) given SLA target & AHT
- **Chat concurrency** — Adjusted FTE using concurrent session ratio
- **Workload-based** — For async channels (email) using tickets-per-productive-hour
- **Shrinkage grossing** — Net→gross FTE conversion
- **SLA risk** — Green / yellow / red classification based on coverage %

## Iteration Workflow

1. Edit `lib/api-spec/openapi.yaml` to add/change endpoints
2. Run `pnpm --filter @workspace/api-spec run codegen` to regenerate Zod schemas + React Query hooks
3. Implement the new route handler in `artifacts/api-server/src/routes/`
4. Use the generated hook (e.g. `useGetPlan(planId)`) in the frontend
5. Edit DB schema in `lib/db/src/schema/` and run `pnpm --filter @workspace/db run push`

## License

Proprietary — internal project.
