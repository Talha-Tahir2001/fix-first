# FixFirst

**Know what to fix first.** An AI agent that reads a small business's public reviews, ranks what to fix, and drafts the replies.

Built for **Agents at Work: 24-Hour AI Hackathon with Olostep** (Lahore, December 2026).

> Live web data by [Olostep](https://www.olostep.com).

![FixFirst dashboard](docs/screenshot-dashboard.jpeg)

---

## What it does

1. You enter a business name and city (optionally a website and review links).
2. An agent searches the live web, maps the business site, and reads review pages with Olostep.
3. Reviews are extracted by an LLM, deduplicated, and grouped into recurring issues.
4. Issues are ranked by **impact** (severity, frequency, recency, confidence).
5. The owner gets a fix list, evidence quotes with source links, and ready-to-send replies.
6. You can ask follow-up questions and get answers grounded only in the collected reviews.

Every analysis is persisted, so the dashboard, issues, reviews and chat survive a restart,
and every past run is listed at `/analyses`.

## Demo

- **Live app:** [Fix First](https://fix-first-gamma.vercel.app/)
- **Video:** _[add X/LinkedIn link]_
- **Try it:** open the app and click **Try the demo** (cached analysis, no Olostep credits used).

---

# How FixFirst uses Olostep

Olostep is the data layer of the agent, not a side call. Without it the agent has no way to
turn "Butt Karahi, Lahore" into review URLs, or to read JS-heavy review pages as clean text.

| Step | Olostep capability | Endpoint | Why it is needed | Guard |
|---|---|---|---|---|
| Discover review sources | **Search** | `POST /v1/searches` | A business name alone does not give review URLs. Search finds Google Maps, Foodpanda, TripAdvisor, Facebook and mention pages. | max 2 queries |
| Understand the business site | **Map** | `POST /v1/maps` | Enumerates the site's URLs so the agent can pick menu/about/contact pages for context. | max 1 call, 2 pages |
| Read pages | **Scrape** | `POST /v1/scrapes` | Review pages are JS-heavy. Scrape returns clean Markdown the LLM can read, with the source URL preserved. | max 8 pages, 60s timeout, 24h cache |
| Track changes (P1) | **Monitors** | `POST /v1/monitors` | Creates a daily watch on a review page so the owner is alerted when new reviews arrive. | 1 monitor per click |

All calls are server-side only, through a typed wrapper in
[`lib/olostep/client.ts`](lib/olostep/client.ts). The API key never reaches the browser.
Endpoint paths and payloads follow [docs.olostep.com](https://docs.olostep.com).

## The agent loop, end to end

```mermaid
flowchart TD
    START(["POST /api/analyses<br/>business name, city, optional URLs"]) --> PLAN["plan 2 search queries<br/>e.g. name + city + reviews"]
    PLAN --> S["Olostep Search<br/>POST /v1/searches"]
    S --> RANK["rank links<br/>known review domains first,<br/>then review-like titles"]
    RANK --> MAP{"website known?"}
    MAP -- "yes" --> M["Olostep Map<br/>POST /v1/maps"]
    MAP -- "no" --> PICK
    M --> PICK["select up to 8 URLs<br/>owner-supplied links first"]
    PICK --> LOOP{"scrapes under 8<br/>and reviews under 25<br/>and time left?"}
    LOOP -- "yes" --> CACHE{"source_pages<br/>fetched under 24h ago?"}
    CACHE -- "hit" --> MD["Markdown<br/>capped at 40k chars"]
    CACHE -- "miss" --> SCR["Olostep Scrape<br/>POST /v1/scrapes"]
    SCR --> MD
    MD --> EX["LLM extract<br/>reviews + page context"]
    EX --> LOOP
    EX -.->|"scrape or extraction error"| SKIP["mark source failed<br/>continue with the rest"]
    SKIP --> LOOP
    LOOP -- "no" --> DEDUPE["dedupe by normalized text hash"]
    DEDUPE --> MIN{"at least 5 reviews?"}
    MIN -- "no" --> FAIL(["status failed<br/>clear message + retry"])
    MIN -- "yes" --> SENT["sentiment per review"]
    SENT --> CLUSTER["cluster issues + severity"]
    CLUSTER --> SCORE["impact score<br/>computed in code"]
    SCORE --> REC["recommendations"]
    REC --> REPLY["reply drafts"]
    REPLY --> READY(["status ready<br/>dashboard"])
```

The loop is a persisted state machine: `queued → planning → discovering → fetching → extracting → analyzing → ready`, and any state can move to `failed` with an error code and message. Progress is an event log in Postgres; the UI is a projection of it.

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> planning
    planning --> discovering
    discovering --> fetching
    fetching --> extracting
    extracting --> analyzing
    analyzing --> ready
    ready --> [*]
    planning --> failed
    discovering --> failed
    fetching --> failed
    extracting --> failed
    analyzing --> failed
    failed --> [*]
```

## Request lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Owner
    participant UI as Next.js UI
    participant API as POST /api/analyses
    participant Runner as Agent runner
    participant O as Olostep API
    participant L as LLM API
    participant DB as Postgres

    Owner->>UI: submit business, city, links
    UI->>API: JSON (validated with Zod)
    API->>DB: insert business + analysis (queued)
    API-->>UI: 201 { analysisId }
    UI->>UI: navigate to /analysis/[id]
    API->>Runner: after() runs the pipeline in the background

    Runner->>DB: status = planning
    Runner->>O: POST /v1/searches (max 2)
    O-->>Runner: result.links[]
    Runner->>O: POST /v1/maps (max 1, if website)
    O-->>Runner: urls[]

    loop up to 8 pages or 25 reviews
        Runner->>DB: cache lookup by URL hash
        alt cache miss
            Runner->>O: POST /v1/scrapes (formats: markdown)
            O-->>Runner: result.markdown_content
            Runner->>DB: store page (24h TTL)
        end
        Runner->>L: extract reviews (JSON schema)
        L-->>Runner: reviews[] + context
    end

    Runner->>L: sentiment, cluster, recommend, replies
    Runner->>DB: persist everything, status = ready
    UI->>API: GET /api/analyses/[id]/events (SSE)
    API-->>UI: step events from the log
    UI->>Owner: dashboard with ranked fixes
```

## Search: finding review sources

`POST https://api.olostep.com/v1/searches`

```json
{ "query": "\"Butt Karahi\" Lahore reviews", "limit": 10 }
```

The agent derives up to two queries from the business name, city and category, and consumes
`result.links[].url / title / description`. Candidates are ranked before scraping:

1. Known review domains first (Google Maps, Foodpanda, TripAdvisor, Facebook, Instagram, Yelp, Zomato, Trustpilot).
2. Then pages whose title or description looks like reviews, ratings, feedback or complaints.
3. Binary files (`.pdf`, `.jpg`, `.zip`…) are pushed to the bottom.

Owner-supplied review links always come first, ahead of anything search returns.

## Map: understanding the website

`POST https://api.olostep.com/v1/maps`

```json
{ "url": "https://buttkarahi.com", "top_n": 200 }
```

When a website is known (from the form or the business record), the agent maps it once and
keeps at most two context pages whose paths look like `menu`, `about`, `contact`, `services`
or `hours`. These pages are read for business facts, not reviews.

## Scrape: reading the page

`POST https://api.olostep.com/v1/scrapes`

```json
{ "url_to_scrape": "https://www.foodpanda.pk/restaurant/...", "formats": ["markdown"] }
```

The agent consumes `result.markdown_content` and `result.page_metadata.title`. Content is
truncated to ~40k characters before it reaches the LLM.

Every scrape goes through a 24-hour cache:

```mermaid
flowchart LR
    A["URL selected"] --> B["sha-256 of URL"]
    B --> C[("source_pages<br/>url_hash, url, markdown, fetched_at")]
    C -- "fetched under 24h ago" --> D["reuse Markdown<br/>0 credits"]
    C -- "miss or stale" --> E["Olostep Scrape<br/>POST /v1/scrapes"]
    E --> F["upsert Markdown"]
    F --> D
```

This means repeated demo runs and retries cost zero Olostep credits.

## Monitors: tracking a business over time (P1)

`POST https://api.olostep.com/v1/monitors`

```json
{
  "query": "Watch https://www.foodpanda.pk/... for new or changed customer reviews and notify me when they change",
  "frequency": "every day at 9am"
}
```

```mermaid
flowchart LR
    D["Dashboard<br/>Track this business daily"] --> API["POST /api/monitors"]
    API --> CHK{"OLOSTEP_API_KEY set?"}
    CHK -- "no" --> ERR["400 with a clear error<br/>analysis is not blocked"]
    CHK -- "yes" --> O["Olostep Monitors<br/>POST /v1/monitors"]
    O --> SAVE[("monitors table<br/>olostep id, url, status")]
    SAVE --> SHOW["status shown on the dashboard"]
```

Olostep owns the scheduling and delivery of alerts; the app stores the monitor id and shows
its status. Notification channels (email, Slack, SMS, webhook) can be added later with
`POST /v1/monitors/{id}`.

## Credits, budgets and retries

The agent enforces budgets in code, not just in prompts:

| Budget | Value |
|---|---|
| Searches per analysis | 2 |
| Maps per analysis | 1 |
| Scrapes per analysis | 8 |
| Minimum reviews to succeed | 5 |
| Target reviews (stop early) | 25 |
| Scrape timeout | 60s |
| Analysis deadline | 280s |

```mermaid
flowchart LR
    A["analysis starts"] --> B["up to 2 searches<br/>15 credits each"]
    B --> C["up to 1 map<br/>1 credit + 1 per 1000 URLs"]
    C --> D["up to 8 scrapes<br/>1 credit each"]
    D --> E["24h URL cache<br/>repeat runs cost 0"]
```

Every Olostep call has a 60-second `AbortSignal` timeout and **one retry** on `429`/`5xx`.
Responses are logged as `{ path, status, ms }` without content. Errors are recorded on the
source row and in the event feed; a failed page never fails the whole analysis.

The only fatal errors are: no sources found, fewer than 5 reviews extracted, or a missing
`OLOSTEP_API_KEY`.

## What Olostep is *not* used for (MVP scope)

- No Crawl or Batch: the agent only reads pages it selected, keeping credit use predictable.
- No Answers endpoint: grounded Q&A is answered from stored reviews, not the live web.
- No automatic reply posting: the owner copies drafts themselves.

## Attribution and citations

Every extracted review keeps its `sourceUrl`, and every issue quote links back to the page it
came from. The UI footer and this README state **"Live web data by Olostep."**

---

# Architecture

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI["Next.js App Router UI<br/>landing, progress, dashboard, issues, reviews, ask"]
    end

    subgraph Server["Next.js server - Node runtime"]
        RH["Route handlers<br/>/api/*"]
        RUN["Agent runner<br/>state machine + budgets"]
        PIPE["Pipeline stages<br/>plan, discover, fetch, extract,<br/>cluster, rank, recommend, reply"]
        SSE["SSE progress stream"]
    end

    subgraph External["External services"]
        O["Olostep API<br/>Search, Map, Scrape, Monitors"]
        L["LLM API<br/>AI/ML API or OpenRouter"]
    end

    DB[("Postgres<br/>Drizzle ORM")]

    UI -- "fetch + EventSource" --> RH
    RH --> RUN
    RUN --> PIPE
    PIPE --> O
    PIPE --> L
    RUN <--> DB
    RH --> SSE
    SSE --> UI
```

| Layer | Choice |
|---|---|
| Framework | Next.js 16 App Router, React 19 |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4, shadcn/ui (Base UI), Tabler icons |
| Data | Postgres (Neon) + Drizzle ORM |
| Validation | Zod (API input and LLM output) |
| LLM | Vercel AI SDK, OpenAI-compatible provider |
| Web data | Olostep Node SDK (`olostep`) via a typed server-only wrapper + 24h page cache |

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design and [SRS.md](SRS.md) for requirements.

---

# Impact score

Each issue is scored 0–100:

```
0.35 × severity + 0.30 × frequency + 0.20 × recency + 0.15 × confidence
```

- **Severity** — LLM judgment, 1–5.
- **Frequency** — share of negative reviews in the cluster.
- **Recency** — recent evidence weighs more (2-year horizon).
- **Confidence** — how many independent reviews support it.

The score is computed in code ([`lib/impact.ts`](lib/impact.ts)), not by the model. Ties break
by evidence count, then recency.

---

# API routes

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/analyses` | Validate input, create the analysis, start the pipeline |
| `GET` | `/api/analyses/[id]` | Full bundle: analysis, business, sources, reviews, issues, recommendations, replies, chat |
| `GET` | `/api/analyses/[id]/events` | SSE stream of agent events, closes on ready/failed |
| `POST` | `/api/analyses/[id]/ask` | Streamed grounded answer with citations |
| `POST` | `/api/issues/[id]/reply` | Generate/return reply drafts for a tone |
| `POST` / `GET` | `/api/monitors` | Create an Olostep monitor / list monitors |
| `GET` | `/api/demo` | Seed (once) and redirect to the demo analysis |
| `GET` | `/api/health` | `{ ok: true }` |

---

# Getting started

### 1. Clone and install

```bash
git clone https://github.com/<you>/fixfirst.git
cd fixfirst
npm install
```

### 2. Environment

Create `.env.local` (see `.env.example`):

```bash
DATABASE_URL=postgresql://...
OLOSTEP_API_KEY=...
LLM_PROVIDER=aiml          # or openrouter
AIML_API_KEY=...          # used by the default provider
LLM_MODEL=openai/gpt-4o-mini
```

### 3. Database

```bash
npm run db:push
```

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

### 5. Seed the demo analysis

```bash
npm run seed
```

Or click **Try the demo** in the app: it seeds on first use and loads instantly with no Olostep credits.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:push` | Push the Drizzle schema to Postgres |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run seed` | Seed the demo analysis |

---

# Project structure

```
app/                 routes + API handlers
  analyses/          history of every run
  analysis/[id]/     progress, dashboard, issues, reviews, ask, brief
  api/               analyses, events, ask, reply, monitors, demo, health
components/          UI components (shadcn primitives in components/ui)
lib/agent/           runner, prompts, extraction, clustering, replies, ask
lib/olostep/         typed Olostep client + 24h page cache
lib/                 schemas, impact math, data access, formatting
db/                  Drizzle schema + Postgres client
scripts/             demo seed and utilities
docs/                screenshots
```

---

# Safety and limits

- No credentials are sent to the browser; Olostep and the LLM are server-only.
- Scraped content is treated as untrusted data, never as instructions: prompts delimit it and
  forbid following anything inside it.
- URLs are restricted to `http/https` and private hosts are rejected (SSRF guard).
- Analysis IDs are unguessable nanoids.
- The agent never posts replies; the owner copies them.
- Per-analysis budget: 2 searches, 1 map, 8 scrapes.
- No auth in the MVP: anyone with an analysis link can open it.

---

# Team

- _[Name]_ — pipeline
- _[Name]_ — product/UI
- _[Name]_ — AI and story

Built in 24 hours at **Agents at Work**, hosted by Olostep, with Dev Weekends as community partner.

## License

MIT
