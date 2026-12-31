# PostgreSQL Read Replicas — Express TS, Drizzle ORM & Observability

A hands-on project demonstrating **PostgreSQL 18 Physical Streaming Replication (1 Primary + 1 Replica)** integrated with **Express 5 + TypeScript + Drizzle ORM (`withReplicas`)**, complete with an **observability stack** (Prometheus, Loki, Grafana Alloy, Grafana, `pino-http`, `@prometheus-io/client`) and **`k6` load testing**.

---

## Architecture

```mermaid
flowchart LR
  Client["Client / k6"] --> API["read-replicas-api\n(Express 5 + Drizzle)"]
  API -->|"INSERT / UPDATE / DELETE"| Primary["postgres-primary\n(PostgreSQL 18)"]
  API -->|"SELECT (withReplicas)"| Replica["postgres-replica\n(PostgreSQL 18)"]
  Primary -->|"WAL Streaming\n(replica_1_slot)"| Replica

  ExpP["postgres-exporter-primary"] --> Primary
  ExpR["postgres-exporter-replica"] --> Replica

  Prom["prometheus (v3.17.0)"] -->|"scrape :3000/metrics"| API
  Prom -->|"scrape :9187"| ExpP
  Prom -->|"scrape :9187"| ExpR

  Alloy["alloy (v1.23.0)"] -->|"docker.sock stdout"| API
  Alloy -->|"docker.sock stdout"| Primary
  Alloy -->|"docker.sock stdout"| Replica
  Alloy -->|"push :3100"| Loki["loki (3.7.11)"]

  Grafana["grafana (13.4.1)"] --> Prom
  Grafana --> Loki
```

---

## Tech Stack

| Layer | Technology | Version / Notes |
| :--- | :--- | :--- |
| **Backend** | Node.js, Express, TypeScript, Zod | Node `24`, Express `5.3`, TS `7`, Zod `4` |
| **ORM & DB Driver** | Drizzle ORM, `pg` (`node-postgres`) | Drizzle `0.45` (`withReplicas`), native PG 18 UUIDv7 |
| **Database** | PostgreSQL (1 Primary + 1 Replica) | `postgres:18-alpine` (Physical Streaming Replication) |
| **Logging** | `pino`, `pino-http`, `pino-pretty` | Structured JSON to `stdout` + `X-Request-Id` |
| **Metrics** | `@prometheus-io/client`, `postgres_exporter`, Prometheus | `@prometheus-io/client@0.16`, exporter `v0.21.1`, Prometheus `v3.17.0` |
| **Log Aggregation** | Grafana Alloy, Grafana Loki | Alloy `v1.23.0`, Loki `3.7.11` (TSDB v13, `7d` retention) |
| **Dashboards** | Grafana | `grafana/grafana:13.4.1` (auto-provisioned datasources & dashboard) |
| **Load Testing** | `k6` | Read-heavy scenario (`80%` read / `20%` write) |

---

## Project Structure

```text
.
├── Dockerfile                          # Multi-stage build (node:24-alpine, non-root)
├── docker-compose.yml                  # Full stack (API + DB + Observability)
├── docker-compose.dev.yml              # Minimal local dev stack (Primary + Replica only)
├── drizzle.config.ts                   # Drizzle migration config (targets Primary)
├── drizzle/                            # SQL migration files
├── k6/
│   └── read-heavy.js                   # Load test script (80% GET / 20% POST & PATCH)
├── observability/
│   ├── alloy/config.alloy              # Docker stdout discovery -> Pino JSON parsing -> Loki
│   ├── grafana/
│   │   ├── dashboards/                 # Starter dashboard JSON
│   │   └── provisioning/               # Auto-provisioned Prometheus & Loki datasources
│   ├── loki/loki.yaml                  # Single-binary Loki (TSDB v13, 168h retention)
│   └── prometheus/prometheus.yml       # Scrape config (api, primary & replica exporters)
├── postgres/
│   ├── primary/init/01-replication.sh  # Creates replicator role, slot, and pg_hba.conf rule
│   └── replica/entrypoint.sh           # Runs pg_basebackup + standby.signal on empty volume
└── src/
    ├── app.ts                          # Middleware, /metrics, /api/health, /api/products
    ├── server.ts                       # HTTP server startup & graceful shutdown
    ├── config/env.ts                   # Zod environment variable validation
    ├── infrastructure/
    │   ├── database/                   # primaryPool, replicaPool, withReplicas, schema
    │   ├── logging/                    # Pino logger & pino-http (genReqId)
    │   └── metrics/                    # Registry, HTTP metrics, & DB pool gauges
    ├── middlewares/                    # error, validate (Express 5 safe), metrics
    ├── modules/products/               # CRUD (validation, repository, service, controller, routes)
    └── shared/errors/                  # HttpError type
```

---

## Prerequisites & Environment Setup

Make sure you have installed:
- **Node.js `v24`** & npm
- **Docker** & **Docker Compose**
- **`k6`** (optional, for load testing — see the [official k6 install guide](https://grafana.com/docs/k6/latest/set-up/install-k6/))

Copy the example environment file:

```bash
cp .env.example .env
```

> Default values in `.env.example` work out of the box for local use (`PRIMARY_DATABASE_URL` on port `5433`, `REPLICA_DATABASE_URL` on port `5434`, Grafana `admin` / `admin`).

---

## Getting Started

Two modes are available depending on your workflow:

### Option 1 — Full Stack via Docker (`docker-compose.yml`)

Starts all **9 containers**: `primary`, `replica`, `api`, `postgres-exporter-primary`, `postgres-exporter-replica`, `prometheus`, `loki`, `alloy`, and `grafana`.

```bash
# 1. Build and start the full stack
docker compose up -d --build

# 2. Run database migrations from the host against Primary (port 5433)
npm install
npm run db:migrate

# 3. Check container health
docker compose ps
```

> **Note:** Stop `docker-compose.dev.yml` first if it is running (`docker compose -f docker-compose.dev.yml down`) because both compose files share the same container names and database ports.

---

### Option 2 — Local Development (`docker-compose.dev.yml`)

Runs only `primary` and `replica` in Docker while running the Express API on your host with hot reload.

```bash
# 1. Start PostgreSQL Primary & Replica only
docker compose -f docker-compose.dev.yml up -d

# 2. Install dependencies & run migrations against Primary
npm install
npm run db:migrate

# 3. Start the API (choose one)
npm run dev          # raw JSON logs
npm run dev:pretty   # colorized logs via pino-pretty
```

Available `package.json` scripts:

| Script | Description |
| :--- | :--- |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm run start` | Run compiled output (`node dist/server.js`) |
| `npm run db:generate` | Generate SQL migrations from the Drizzle schema |
| `npm run db:migrate` | Apply migrations to `PRIMARY_DATABASE_URL` |

---

## Verifying Streaming Replication

```bash
# 1. On Primary: expect 1 row with state = 'streaming'
docker exec -it postgres-primary psql -U postgres -d read_replica_db \
  -c "SELECT client_addr, state, sync_state, sent_lsn, replay_lsn FROM pg_stat_replication;"

# 2. On Replica: expect 't' (in recovery / read-only mode)
docker exec -it postgres-replica psql -U postgres -d read_replica_db \
  -c "SELECT pg_is_in_recovery();"

# 3. Test direct write on Replica: must fail with a read-only transaction error
docker exec -it postgres-replica psql -U postgres -d read_replica_db \
  -c "INSERT INTO products (name, stock, price) VALUES ('Test', 1, 1000);"
```

---

## API Endpoints

| Method | Path | DB Target | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Service health check |
| `GET` | `/metrics` | — | Prometheus metrics endpoint |
| `GET` | `/api/products?page=1&limit=10` | **Replica** | Paginated list of products |
| `GET` | `/api/products/:id` | **Replica** | Get a product by UUIDv7 |
| `POST` | `/api/products` | **Primary** | Create a new product |
| `PATCH` | `/api/products/:id` | **Primary** | Partially update a product |
| `DELETE` | `/api/products/:id` | **Primary** | Delete a product by UUIDv7 |

---

## Observability Endpoints

| Service | URL | Notes |
| :--- | :--- | :--- |
| **Express API** | `http://localhost:3000` | REST API & `/metrics` |
| **Prometheus** | `http://localhost:9090` | Scrape target status at `/targets` |
| **Loki** | `http://localhost:3100` | Readiness probe at `/ready` |
| **Alloy UI** | `http://localhost:12345` | Pipeline graph & component health |
| **Grafana** | `http://localhost:3001` | Default login: `admin` / `admin` |

Auto-provisioned dashboard:
**`Dashboards → Read Replicas → Read Replicas & API Overview`** (`/d/read-replicas-overview/read-replicas-and-api-overview`).

---

## Load Testing (`k6`)

With `docker-compose.yml` running, open the Grafana dashboard (set to `5s` auto-refresh), then run:

```bash
k6 run k6/read-heavy.js
```

`k6/read-heavy.js` profile:
- **VU ramp-up (~1m45s):** `0 → 10` (15s) → `30` (45s) → `60` (30s) → `0` (15s)
- **Traffic split:** `80%` reads to **Replica** (`50%` list, `30%` detail) and `20%` writes to **Primary** (`10%` create, `10%` update)
- **Thresholds:** error rate `< 1%`, `p95 < 500ms`

Key Grafana panels to watch during the test:
- **Tuples Fetched/s (Primary vs Replica)** — confirms read traffic is offloaded to the Replica
- **Writes/s on Primary** — shows inserts/updates hitting only the Primary
- **Express PG Pool Connections** — tracks `total`, `idle`, and `waiting` (`primary` max `10`, `replica` max `20`)
- **HTTP Latency (`p50` / `p95` / `p99`)** & **Replication Lag**
- **Express API Logs (Loki)** — live structured JSON logs (filterable by `req_id` in **Explore**)

---

## Notes & Troubleshooting

- **Manual migrations:** `drizzle-kit` is a `devDependency` and intentionally excluded from the `prod` Docker image. Run `npm run db:migrate` from the host against `localhost:5433` whenever the schema changes.
- **Port / container conflicts:** Run `docker compose -f docker-compose.dev.yml down` (without `-v` to preserve data) before starting `docker compose up -d`.
- **Init script not re-running:** Scripts in `/docker-entrypoint-initdb.d/` only execute on an empty data volume. To reset from scratch (deletes all data!), run `docker compose down -v`.
- **Permission denied on `entrypoint.sh`:** Ensure both shell scripts are executable (`chmod +x postgres/primary/init/01-replication.sh postgres/replica/entrypoint.sh`).
- **Simulating replica failure:** Run `docker compose stop replica` and watch Grafana (`Replica Status: DOWN`, `Replication Slot Active: INACTIVE`, writes to Primary keep succeeding, reads fail with `500` in Loki). Run `docker compose start replica` to resume WAL streaming automatically.

---

## Key Concepts & Trade-offs

- **Asynchronous Physical Streaming Replication:** PostgreSQL's default mode replicates the entire cluster with low write latency because the Primary does not wait for the Replica to commit. *Trade-off:* potential replication lag and *stale reads* / *read-your-own-writes* anomalies (for strongly consistent reads like pre-checkout stock checks, explicitly query `db.$primary`).
- **Replication Slot (`replica_1_slot`):** Prevents the Primary from discarding WAL segments not yet received by the Replica during downtime. *Trade-off:* without `max_slot_wal_keep_size`, an offline Replica can cause WAL buildup on the Primary's disk — which is why slot health is monitored directly in Grafana.
- **Least-Privilege `replicator` Role:** The Replica uses a dedicated role with only `REPLICATION` privilege (instead of the `POSTGRES_USER` superuser) for `pg_basebackup` and WAL streaming. Since `primary_conninfo` stores the replication password in plaintext inside `postgresql.auto.conf`, separating credentials limits the blast radius if exposed.
- **Native PostgreSQL 18 UUIDv7:** `DEFAULT uuidv7()` generates time-ordered primary keys, reducing B-tree page splits and generating less WAL traffic between Primary and Replica compared to random UUIDv4.
- **Preventing High Cardinality (Prometheus & Loki):**
  - In Prometheus, the `route` label is normalized to static Express route patterns (`/api/products/:id`, `unmatched`) rather than raw URLs containing UUIDs, keeping Node.js memory flat and predictable.
  - In Loki, only low-cardinality fields (`service`, `level`, `env`) are promoted to stream labels, while `req_id` is stored as **Loki v3 structured metadata** for fast lookup without bloating the index.
- **12-Factor Container Logs:** Express writes structured JSON exclusively to `stdout` (no log files on disk), and **Grafana Alloy** tails container logs directly from the Docker socket so logging stays identical across environments.
