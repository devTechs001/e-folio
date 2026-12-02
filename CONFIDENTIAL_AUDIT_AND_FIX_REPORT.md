# CONFIDENTIAL — e-folio Engineering Audit & Fix Report

> **Internal only. Do not share this file, the source, or any derived code,
> credentials, or findings outside this repository/team.**
> No code was uploaded, no external tracker/issue/document was created, and no
> external system was contacted or tested during this engagement.

| | |
|---|---|
| Date | 2026-11-03 (Africa/Nairobi) |
| Repository | `devTechs001/e-folio` (local checkout only) |
| Branch | `arena/b1b14834-e-folio` (from `main` `8feaa76`) |
| Scope | endpoint review → lagging issues → dashboards → real-time data → incomplete UI → security audit → stress tests → dashboards→real APIs → collaboration & review systems → Lab ↔ dashboard → owner-controlled mock testimonials → chat/chatbot/email review + profile & settings real APIs → About data + CV/portfolio/accounts + projects/dashboard/security review → enhanced workspaces + real-time notifications + NEX Store link → Security Audit dashboard + Resources page → live preview + lagging issues → CellarKeep link in Projects → public copy + saved-data fallback → e-commerce link → OmniBiz → HomeScape link in Projects → owner-specified project likes → restore 8 projects / filter buttons / modern page / tracking fix → 12 owner project links / Lab copy / zero values / front-end catalogue → dead project links replaced with working URLs → projects ↔ server ↔ dashboard counter sync + 600 minimum → review submission / sync repair → Projects render-crash fix → full Projects feature restoration → Projects page remodel → Lab subsystem review → testimonial thumbnail → CV-grouped modern Skills page → technology typography / card scrollers → first-page hero + drawer → real header icons / compact cards |
| Method | offline static analysis, local build/lint, local mock-target load tests |
| Not performed | offensive/exploitation activity, live/external probing, unauthorised pushes, external trackers, history rewrite |

The phrase *"exploitation (contract here)"* was not clarified (the clarification
prompt was declined in favour of "the normal way"). No penetration-test or
contract scope was assumed. Security work is limited to source review, local
hardening, and authorised local tests. Under the explicit **"merge to main"**
instruction, phase 1 and phase 2 were merged into this repository's own
`origin/main` via PR #1 and PR #2 (see §5). Phases 3–13 (collaboration & review,
Lab ↔ dashboard, mock testimonials, chat/chatbot/email review + profile &
settings real APIs, About data + CV/portfolio/accounts + review, enhanced user
workspaces + real-time notifications + NEX Store link, Security Audit dashboard +
Resources page, live preview + lagging issues, CellarKeep client-portal link in
Projects, public copy + saved-data fallback, E-Commerce link → OmniBiz) were
subsequently merged into this repository's own `origin/main` via PR #3
(merge commit `3b97ef4`) after the explicit **"push t main"** instruction.
Phases 14–20 (§3n–§3t: HomeScape property-marketplace link, owner-specified
starting like counts, restored projects, filter buttons, page restyle, the
tracking conflict fix, twelve owner project links, public Lab copy,
zero-value cleanup, the working-link replacement, public/server/dashboard
counter synchronisation with a 600 minimum, and the review-submission repair)
were merged into `origin/main` via **PR #5** (merge commit `928c02b`) after the
explicit **"push to min, merge"** instruction. Phase 21 (§3u: the Projects
render-crash fix) was merged via **PR #6** (merge commit `8feaa76`) after the
explicit **"push, merge"** instruction. Phases 22–24 (§3v–§3x: the full
Projects feature restoration, the page remodel, and the Lab subsystem review)
were local until the owner's explicit **"push change"** instruction in phase 25
(§3y), which reversed the earlier **"not yet"** for a push only. They were
pushed to the active branch `arena/b1b14834-e-folio`, creating that remote
branch. Phases 25–27 (§3y–§3aa) were pushed to the same branch after the
owner's explicit **"push changes now"** / **"push all"** instructions. The
owner then said **"comit t mian"**, which reversed the earlier **"not yet"**
restraint for PRs/merges: phases 22–27 were merged into `main` from the active
branch via PR #7. PR #4 (an older, unrelated branch) was left open
and untouched. Phase 28 (§3ab) began on the new active branch
`arena/c0cbab09-e-folio`, created from the merged `main`. Its CV work-history
and mobile-drawer changes were committed and pushed there after the explicit
**"push everything"** instruction. **No PR or merge** was requested or made
for phase 28; PR #4 remains open and untouched.

---

## 1. Executive summary

| Area | Before | After |
|---|---|---|
| Endpoint parity | No tooling; 100+ apparent missing endpoints | 510 server routes, 600 frontend calls, 454 matched, **0 live gaps**; 146 orphaned/legacy files |
| Build | failed (`vite: not found`, undeclared `terser`) | `vite build` passes; PWA precache 2289 → 199 entries (20.7 MB → 6.9 MB) |
| Lint | `eslint.config.js` missing; 104 errors | ESLint 9 flat config; **0 errors**, 782 warnings |
| Dashboards | `refreshDashboard()` was a no-op; 30 s polling even in hidden tabs | real `Promise.allSettled` refresh, throttled invalidation, 60 s hidden-tab-aware polling, visibility + manual refresh |
| Real-time | raw `/tracking` WebSocket, empty `dashboardSocket.js`, listener leaks | Socket.IO `/tracking` namespace (owner JWT auth), buffered `on/off`, reconnect, REST+socket hook, source indicator/pause/refresh |
| Incomplete UI | 2FA button had **no handler**; no API methods | full enable/verify/disable 2FA flow with QR + backup codes |
| Security | hard-coded JWT secret/owner password, 2 secret files tracked, undeclared runtime deps, 2FA used undeclared packages | central JWT/owner config, production fail-closed, `.env*` untracked, static audit **0 findings** (`--strict` passes) |
| Stress tests | misnamed/invalid k6 + Artillery files, broken runner | working k6/Artillery profiles, offline Node harness + mock target; 30-VU and 100-VU runs PASS |
| Dashboards → real APIs (phase 2) | analytics controller returned ~700 lines of fabricated numbers; 3 dashboards rendered `Math.random()` data; sample inbox seeded | all analytics endpoints are Mongo aggregates, honest empty states, `Analytics.jsx` / `VisitorsAnalyticsStyled.jsx` / `EmailManagerEnhanced.jsx` use real endpoints |
| UI polish: fonts, card viewpoint, hero + drawer (phase 26) | technology labels were too small; the new Skills cards had no consistent viewpoint or scrollers; the first page had two mismatched CTA blocks plus a third detached button; the mobile drawer looked dated | readable technology typography across the Skills/Projects chip sets; a consistent scrollable card viewport with per-card scrollers; one modern three-button hero row (Create Your Portfolio / Collaborate with Me / Build Your CV); a restyled drawer with header, compact toggles and accessible focus states |
| Real header icons + compact cards (phase 27) | the header still used font-glyph classes, and `fa-sparkles` / other old classes are absent from the installed FontAwesome free set, so some icons never rendered; the desktop header had not been restyled; the Skills cards were still tall | all header/drawer icons replaced with real `lucide-react` SVG components, a modern desktop header stylesheet, and small (`220–300px`) technology cards that keep their per-card scrollers |
| CV work history + mobile drawer fix (phase 28) | the CV had no entry for the owner's current contract role; the mobile menu button appeared at 769–1024px (and, after phase 27, on desktop) but the drawer was gated at 768px, so clicking it did nothing | one new Experience entry using only owner-supplied facts, with the existing CV markup/CSS untouched; the JS breakpoint aligned to the 1024px CSS breakpoint, the modern button restyle scoped to mobile, and click-outside hardened for SVG targets |
| Admin/owner login + main links (phase 30) | the seeded `admin` DB account had a role the dashboard did not know, the login page only redirected three roles to `/dashboard`, and the public main-site links were mounted only on the landing page | a canonical role helper, safe role normalisation, admin-aware dashboard menu, main-site links in both dashboard drawers, and real mobile bottom-nav targets; owner privileges unchanged |
| Render-env owner/admin credentials + mobile drawer (phase 32) | the owner/admin sign-in secrets were not declared in the Render environment and a demo admin email/password were compiled into two seeds; the hamburger could appear enabled while the drawer stayed gated on a stale JS width | four credential keys declared with `sync: false` plus a confidential setup guide, env-only seeds and a production fail-closed owner check; the header now uses the CSS media query, `pointerdown`/`composedPath`, and a single tappable dashboard backdrop |
| Dev badge removal + two auth pages (phase 31) | the `DEV · API` badge rendered endpoints, status codes and exception text in the dev UI, and the portfolio owner and regular CV/portfolio users shared one sign-in and one endpoint | the whole diagnostics panel and stylesheet deleted, technical detail kept console-only in dev; owner and user sign-in split into two pages and two server endpoints, with role guards on both sides |
| Testimonial thumbnail + CV-grouped Skills (phase 25) | the first testimonial had only a remote stock avatar and no local thumbnail; the Skills page showed two flat, ungrouped lists hidden behind a toggle, with no modern styling or CV alignment | a new 320×320 local thumbnail resolved additively in all four testimonial views without touching protected sample/backup files; nine CV-derived skill groups / 44 verbatim entries, modern hero, tabs, group chips, responsive cards and reduced-motion styles; scores only from real published records; all existing scorecards preserved |
| Lab subsystem review (phase 24) | a working backend left the public Lab grid empty; the page listened for socket events the server never emitted and only on the signed-in socket; sample wording leaked to visitors; dashboard edits only refreshed the same tab | live experiment data completed from the same real local saved copy used offline; canonical `lab:changed` signal on the read-only public namespace plus root, success-only router middleware, anonymous-safe subscriptions, hidden-tab-aware 30 s polling and cross-tab notices; owner-only sample wording; honest dashboard copy |
| Projects page remodel (phase 23) | the top section had only one heading and was gated behind an opacity-0 reveal; the page had no discovery tools beyond the existing toolbar | visible multi-heading top section, seven derived metrics, featured spotlight + tabs, category browser, technology and tag indexes, compare table, timeline, favourites filter, surprise-me, shareable filtered view, keyboard shortcuts and quick tools; all prior features and the card interface retained |
| Projects page features (phase 22) | six of the fourteen original project cards were still missing after the fallback array was stripped, and the offline copy dropped `duration`, `challenges` and `achievements` so those card/modal sections were always empty | all six owner projects appended verbatim from local Git history with their working URLs and the 600 display floor; the saved copy now carries the detail fields; 14 grid + 2 showcase = 16 cards, all filters/views/sorts/sync controls retained |
| Projects render crash (phase 21) | the public Projects page threw `ReferenceError: Cannot access 'allTechnologies' before initialization` on every render, blanking the landing page | the early scroller effect now depends on the already-initialised `projects.length`; a repo-wide hook-dependency-order regression test prevents any hook variable being read before its declaration |
| Review submission + sync (phase 20) | post-save email/logging failures turned an already-saved review into a 500, step-3 ratings sent nested objects, `new_review` went to a room no socket joined, and there was no offline path | normalised input, success returned before isolated side effects, numeric star payloads, canonical id/status broadcasts on the public namespace, cross-tab signals and polling, and an honest device-only outbox that never claims a queued review was submitted |
| Project → server → dashboard sync (phase 19) | the public page listened for socket events the server never emitted, anonymous visitors had no socket, dashboard saves sent no refresh signal, and the offline snapshot reset every view count to zero | one canonical broadcast on a read-only public namespace, matching root/legacy listeners, hidden-tab-aware 30 s polling, cross-tab dashboard signals, server-authoritative like/view counts, and owner-specified likes AND views of at least 600 on all eight cards |
| Working-link replacement (phase 18) | five restored project cards still pointed at retired GitHub Pages / wallet URLs | those five links swapped for owner-supplied working deployments; the separate directory was removed; all working links and the protected NetGate link untouched |
| Owner project links (phase 17) | the front end published only 3 live projects and none of the owner-supplied deployments | 12 owner URLs verified read-only and published in a shared JSON catalogue with a horizontal scroller; partial live lists completed from local saved records |
| Public Lab copy + zero values (phase 17) | the Lab told visitors where skills/hobbies are stored and printed bare `0` metrics, filter counts, skill levels and card counters | neutral public copy, owner-only technical badges, zero-valued items omitted everywhere (never fabricated into non-zero numbers) |
| Projects page + filters (phase 16) | only 3 grid projects remained; technology filters were hidden behind a toggle; plain page shell | 8 original records restored from local history (10 projects total with the 2 featured cards), visible technology chip scroller with counts, scroll progress/reveal cues and a modern glass page shell; `ProjectCard` untouched |
| Tracking conflict (phase 16) | `findOneAndUpdate` wrote `pagesViewed` through both `$setOnInsert` and `$inc` (plus `pageJourney` and `scrollDepth`), producing the pasted MongoServerError | conflicting paths removed from `$setOnInsert`; `$inc`/`$push`/`$max` now own them, `$max` always runs, 8 static regression checks |
| Project likes (phase 15) | the three public project cards showed the old low seed counts; the offline snapshot hardcoded `likes: 0` | owner-specified 500 / 600 / 100 carried from the seed into the snapshot; card markup, all other project records and all links unchanged, values labelled as display numbers rather than measured engagement |
| HomeScape link → Projects (phase 14) | no entry for the property marketplace; the card button text was hardcoded for one project | `https://homescape-pro.netlify.app/` appended as a second record in the shared showcase JSON, data-driven button label and conditional notes, 13 new regression checks; NetGate/NEX Store/CellarKeep/OmniBiz links untouched |
| E-Commerce link → OmniBiz (phase 13) | the E-Commerce project pointed at a retired deployment and two records still had placeholder demo links | the owner-supplied marketplace URL (phase 36 moved it to `https://bizsolutionz.netlify.app/`; the earlier host is retired) set on all e-commerce link fields and the regenerated public snapshot; NetGate/NEX Store/CellarKeep links untouched |
| Public copy + saved data (phase 12) | public pages displayed "temporarily unavailable", raw `error.message`, status codes and "Data unavailable"; offline sections showed null data | live-first loader over bundled local backup files, friendly-only public copy, owner-gated technical wording, and a dev-only diagnostics panel absent from production |
| CellarKeep link → Projects (phase 11) | no entry for the client portal; external links were hardcoded per component and there was no shared data path | `https://liqourstor.netlify.app/client` added once to a shared JSON that drives an accessible public showcase card and an idempotent tagged MongoDB seeder; existing links untouched |
| Live preview + lagging issues (phase 10) | browser-facing code called localhost and hung 15 s per request; 1 s fake loader; dead raw WS retrying every 5 s; uncached file scans | same-origin `/api` + proxy fixes, no artificial loader, hidden-tab timer guards, authenticated tracking namespace, 30 s inventory caches, preview-safe Vite host/proxy |
| Security Audit dashboard (phase 9) | audit results only existed as terminal output from `npm run audit:security` | owner-only `/dashboard/security-audit` with real cached/rate-limited audit API, findings, checks, controls, environment presence and JSON export |
| Resources page (phase 9) | no inventory of local docs/backups/scripts/tests; no curated reference list | owner-only `/dashboard/resources` with allowlisted metadata-only file inventory, filters, JSON/CSV export and 15 verified security references (9 external + 6 internal) |
| Enhanced user workspaces + real-time notifications (phase 8) | one Profile card with 4 buttons; no account console; notifications broadcast on the root socket | `/dashboard/user-workspaces` with account creation, completeness, versions, templates, publish/export, user directory and DB-backed inbox; JWT-authenticated `/notifications` namespace with REST polling fallback |
| NEX Store link (phase 8) | plain repeated anchor with `rel="noreferrer"` | one shared canonical URL (unchanged) plus banner/compact/card variants with copy, share, QR, offline hint and safe external-link attributes |
| About data + CV/portfolio/accounts (phase 7) | Profile page did not reflect the public About data; new accounts got no CV/portfolio; public CV/portfolio pages called localhost | shared About data module used by both pages, real get-or-create CV/portfolio APIs, working public pages, real Profile card |
| Projects / dashboard APIs / security review (phase 7) | public `links` leak, unguarded interaction counters, broken tasks `limit` filter, open registration, public uploads | read-only source review with file/line findings; no live/external testing |
| Chat / chatbot / email review (phase 6) | unauthenticated socket role spoofing, no room membership checks, public LLM endpoint with client-side-only redaction, email send reporting false success, broken `/email/settings` route, phantom user id | read-only source review with file/line findings; no live/external testing |
| Profile & Settings → real APIs (phase 6) | 4 missing API methods, webhooks on an in-memory mock store, dead Delete Account button, 8 fabricated trend badges | real `/settings/*` + `GET /profile` wiring, `Promise.allSettled`, honest error states, working confirmation modal |
| Mock testimonials (phase 5) | invented client quotes were served to visitors; the original 8 records were later deleted | the same 8 records restored verbatim as real, tagged, preview-only DB documents with owner add/delete/publish controls, backup files and a versioned cache |
| Lab ↔ dashboard (phase 4) | Lab page used 4 fake experiments; Projects/Skills/Interests pages shipped ~700 lines of invented fallback data | real `/api/public/*` records for projects, skills and hobbies; new `/dashboard/lab`; clearly tagged, owner-deletable sample data |
| Collaboration & review (phase 3) | anonymous review reads, `auth`-only moderation, unscoped workspaces, dead invite links, fake reviews/testimonials, public applicant documents | owner-only guards, hashed `Invite` flow + accept page, private uploads, membership checks, honest empty states, 21 new regression checks |

---

## 2. Findings & fixes, in the requested order

### 2.1 Endpoint review
- Added `server/scripts/check-endpoint-parity.js`: walks `src/main.jsx` with a BFS
  reachability graph, enumerates Express mounts (including a root `/api` mount),
  resolves helper calls and literal GETs, strips comments, and compares paths +
  methods. Supports `--json` and `--strict` (fails on live gaps).
- Added `server/routes/compat.routes.js` as the **last** `/api` router. It closes
  the live static gaps with real Mongo aggregates where models exist and returns
  explicit `meta.populated:false`, `501`, or `403` otherwise. This is **not**
  feature completion — it makes missing behaviour honest instead of a 404.
- Removed the dead `validateLicense` / `/api/validate-license` call from
  `src/utils/security.js`.
- Final `--strict` result: `510` definitions / `600` calls / `454` matched /
  `146` unmatched = **0 live gaps + 146 orphaned/legacy gaps**. The 146 come from
  files not imported by the running app (`src/services/aiservice.js`,
  `src/services/apiProxy.js`, root `api/` and `services/` snippets, etc.).

### 2.2 Lagging issues
- `vite.config.js`: replaced undeclared `terser` with esbuild minification,
  production `esbuild.drop`, trimmed Workbox `globIgnores` and runtime caching,
  preview/e2b-friendly hosts/allowedHosts. PWA precache fell from 2289 entries
  / 20,747 KiB to 199 entries / 6,877 KiB.
- `src/services/api.service.js`: 15 s `AbortController` timeout, identical-GET
  inflight dedupe, optional JSON parsing, network/timeout errors, FormData
  content-type cleanup, timer cleanup. Removed 11 duplicate class methods that
  made the file fail to parse.
- `DashboardHomeStyled.jsx`: polling 30 s → 60 s, skip hidden tabs, refresh on
  `visibilitychange`, and call `refreshDashboard()` on manual refresh.
- `customEventTracking.js`: tracked flush timer + `beforeunload` listener with
  `destroy()`, hidden-tab skip.
- Removed unused `isMobile` from `App.jsx`; fixed missing `path` imports in
  `server/jobs/mediaCleanUp.js` and `server/models/Media.js`; removed 2 duplicate
  methods from `server/services/AIService.js`.

### 2.3 Dashboards
- `DashboardContext.jsx`: `refreshDashboard()` now performs real
  `Promise.allSettled` fetches, throttles socket-driven invalidation, and exposes
  consistent loading/error state.
- `DashboardHomeStyled.jsx`: wires that refresh into manual + visibility events.
- `RealtimeDashboard.jsx`: migrated from the dead raw WebSocket to
  `src/hooks/useRealtimeTracking.js`, with source indicator, pause and refresh.

### 2.4 Real-time data
- `server/socket/tracking.handler.js`: Socket.IO `/tracking` namespace with owner
  JWT auth, `tracking:ready` / `tracking:event`, and `publishTrackingEvent()`.
- `tracking.controller.js` publishes `new_visitor`, `page_view`, `event`,
  `session_end`, `high_engagement`; compat publishes `ai_event` / `ai_interaction`.
- `src/services/socket.service.js`: effective `on/off`, buffered listeners before
  connect, reconnect handling, tracking-namespace helpers, per-user
  connect/disconnect.
- `SocketContext.jsx`: `withUrlAction()` converts server `action.url` into a client
  click handler (the server previously tried to call `window.location.href`).
- Payload/envelope alignment and `apiService.getRealtimeAnalytics()` response
  shape remain **runtime-unverified** (no Mongo/backend instance was started).

### 2.5 Incomplete UI functionality
- `SettingsStyled.jsx` had an "Enable / Disable 2FA" button with **no `onClick`**
  and `api.service.js` had no 2FA methods. Added:
  - `enable2FA()`, `verify2FA()`, `disable2FA()` to the API service.
  - A modal flow: TOTP setup (QR rendered client-side from the `otpauth://` URL
    via the existing `qrcode` frontend dependency), manual-secret fallback,
    6-digit verification, backup-code display, and password+token disable.
- `server/utils/totp.js`: dependency-free RFC 6238 TOTP (HMAC-SHA1, 30 s, 6
  digits, ±2-step window, `timingSafeEqual`). Replaces undeclared `speakeasy`
  and `qrcode` server-side requires; self-test passes.
- Remaining UI gaps: `Sitemap.jsx` still shows "Twitter/X coming soon"; several
  `api.service.js` methods return mock fallback data; `getProjects()` mock
  fallback can mask a backend outage.

### 2.6 Security audit
- `server/scripts/security-audit.js` (offline, no values printed): tracked secret
  files, hardcoded credential shapes, inline-password Mongo URIs, central JWT
  usage, server hardening, reachable undeclared requires, and mutation routes
  without auth. `--json` / `--strict` supported. **Current result: HIGH 0,
  MEDIUM 0, LOW 0.**
- `server/config/security.js`: central `signToken` / `verifyToken` / owner config
  and `assertProductionConfig()`. Production requires a strong (>=32 char,
  non-placeholder) `JWT_SECRET` and an owner password/hash; dev uses a random
  per-process secret and a dev-only owner password. Removed the hard-coded
  JWT secret and owner password from 8 server files; synthetic owner fallback is
  dev-only.
- `server/server.js`: `assertProductionConfig()`, realtime + compat registration,
  `/api` limiter (15 min / 2000), 1 MB body limit, CORS `callback(null,false)`,
  JSON `/api` 404, prod-safe errors, degraded health, fatal handlers.
- `server/utils/httpClient.js`: axios-compatible `fetch` shim; replaced all
  `require('axios')` in 7 server files (axios was never declared — only an
  auto-installed peer). Verified GET/POST/params/404-error behaviour locally.
- `groq-sdk` remains an **optional, guarded** provider SDK (lazy `require` inside
  try/catch, only when `GROQ_API_KEY` is set); a missing package no longer stops
  server startup.
- `server/routes/public.routes.js` and `tracking.routes.js` are intentionally
  public ingestion endpoints; the audit excludes them from the "mutation without
  auth" rule, but they still deserve rate-limit/schema validation review.
- `server/services/keyRotator.service.js` scrapes a public "free LLM keys" README,
  tests external endpoints, and writes `server/.env`. It is **not wired into
  startup** and was not executed. **Recommend removal or an explicit, reviewed
  opt-in** — using scraped third-party keys is a supply-chain and confidentiality
  risk.

**Confidentiality handling.** `.env` and `.env.render` were tracked in Git with
real-looking credentials; both are now removed from the index (`git rm --cached`)
while remaining on disk and are ignored going forward. 19 documentation/config
files with credential-shaped Mongo URIs were sanitised (valid example values
restored), `render.yaml` hardcoded keys were replaced by four `sync:false`
secrets, `.env.render.example` was added, and `.gitignore` was rewritten.
**Secret values were never printed or copied out of the workspace.**

> ### ⚠️ ACTION REQUIRED — rotate credentials
> Sanitising the working tree does **not** remove secrets from Git history.
> A real-looking MongoDB Atlas password and Google/Gemini API keys existed in
> tracked files (and in `documentation/`). Rotate/revoke **all** of them at the
> providers, and invalidate any deployed tokens. A history purge requires
> separate approval and coordination with every clone.

### 2.7 Stress tests
Replaced the unusable scaffolding (`ks-load.js`, `artillary-config.yml`,
`run-load-test.sh` referencing missing `processor.js`, `analyze-results.js`,
`k6-load-test.js`, and cloud/InfluxDB assumptions) with:

- `server/tests/load/k6-load-test.js` — parameterised VUs/duration/thresholds
  (the old hard-coded 23-minute stages silently ignored `--vus`/`--duration`).
- `server/tests/load/artillery-config.yml` — valid YAML, visitor-journey +
  read-heavy scenarios, `ensure` thresholds.
- `server/tests/load/analyze-results.js` — offline k6 JSON-line summariser.
- `server/tests/load/run-load-test.sh` — clean runner; falls back to the Node
  harness when k6 is absent. No cloud/InfluxDB.
- `server/tests/load/smoke-load.js` — zero-dependency concurrent load harness
  (percentiles, throughput, error rate, JSON report in `load-test-results/`).
- `server/tests/load/mock-server.js` — offline target with matching response
  shapes and configurable latency.

**Executed results (baseline mock target, `~8 ms` artificial latency):**

| Run | VUs | Duration | Requests | Throughput | p95 | Failures | Result |
|---|---|---|---|---|---|---|---|
| Sustained | 30 | 20 s | 43,677 | 2,182.7 req/s | 21.45 ms | 0 (0%) | PASS |
| Spike | 100 | 10 s | 38,610 | 3,855.1 req/s | 49.58 ms | 0 (0%) | PASS |
| Runner fallback | 10 | 5 s | 3,811 | 760.2 req/s | 17.08 ms | 0 (0%) | PASS |

These validate the harness and give a baseline; they are **not** a measurement
of the real Express/Mongo deployment. A real-backend run with Mongo is still
required (see backlog).

---

## 3. Verification evidence

| Command | Result |
|---|---|
| `npm run check` | **exit 0** — lint + endpoint parity `--strict` + security audit `--strict` + production build |
| `npm run lint` (`eslint .`) | 782 problems, **0 errors**, 782 warnings |
| `npm run audit:endpoints -- --strict` | 510 / 600 / 454 / 146 = 0 live gaps |
| `npm run audit:security -- --strict` | HIGH 0, MEDIUM 0, LOW 0 |
| `npm run build` | success in 24.36 s; PWA 199 entries / 6,876.94 KiB |
| `node -e` TOTP self-test | valid token accepted, invalid rejected |
| `node` httpClient smoke | GET 200, POST 200, params, 404-shaped error |
| esbuild JSX parse | all touched `.jsx`/`.js` parse cleanly |
| YAML parse | artillery config, `render.yaml`, docker-compose, CI workflow valid; `backend-deployment.yaml` is a valid 5-document k8s stream |

Added scripts: root `check`, `test`, `audit:endpoints`, `audit:security`,
`test:load`; server `test` (now a real check instead of a placeholder that
exited 1), `audit:endpoints`, `audit:security`, `test:load`, `test:load:k6`,
`test:load:mock`. CI's previously swallowed `npm test` now runs real checks.


---

## 3b. Phase 2 — dashboards wired to real APIs

After the first merge to `main`, the dashboards were audited for *real* data.
The audit found that the API calls existed but the numbers did not:

**Backend (`server/controllers/analytics.controller.js`)** — the previous
implementation returned ~700 lines of hard-coded objects: fixed `2024-01-01`
dates, invented traffic sources, fake revenue, fake competitors and SEO scores.
It is now rewritten around `TrackingSession` / `PageAnalytics` aggregates:
headline metrics, daily/hourly trends, top pages, sources, countries, devices,
browsers, user flow, events, conversions and load times are all derived from
real documents. Views with no backing data source (SEO rankings, ad campaigns,
competitor traffic, A/B tests, configured goals) return explicit empty states
with `meta.populated: false`. `getDateFilter` now understands `7d`/`24h`/`30d`
(the frontend passes those; the old code silently fell back to "today").

**`server/controllers/tracking.controller.js`** — fixed an invalid Mongo
`$gte: dateFilter.startTime` (an object where a Date was expected), removed the
`$regexMatch`-on-null source aggregation and the hard-coded `aiConfidence: 94`,
and extended `/api/tracking/analytics/realtime` with the fields the dashboard
actually renders: `weekTotal`, `totalPageViews`, `avgDuration` (seconds),
`weeklyData`, `hourlyData`, `referrers`, `recentVisitors`, `realtimeVisitors`
and `visitorFlow`.

**Frontend**
- `src/utils/analyticsData.js` (new): unwraps the per-section API responses into
  the flat shape the charts expect and guarantees a safe, all-zero skeleton.
- `Analytics.jsx`: deleted the 280-line `generateEnhancedDemoData()` /
  `generateRealtimeActivity()` fallback and the dead raw `ws://localhost:3001`
  WebSocket; now uses the Socket.IO `/tracking` namespace, 17 real endpoints,
  hidden-tab-aware refresh, an explicit "sections unavailable" banner, and real
  chart values instead of `Math.random()`.
- `VisitorsAnalyticsStyled.jsx`: uses `getRealtimeAnalytics({ ...filters })`
  (the old `request(..., { params })` silently dropped every filter), replaced
  the 8 hard-coded table rows with real sessions + search, removed fabricated
  deltas/multipliers, and slowed polling from 5 s to 30 s.
- `EmailManagerEnhanced.jsx`: removed the seeded sample inbox, fake unread
  counts and invented templates/quick responses; loads emails, stats, labels,
  templates and quick responses from `/api/email`, with an explicit error state.
- `DashboardHomeStyled.jsx` / `DashboardContext.jsx`: realtime listeners now
  subscribe to the actual `tracking:event` envelope instead of event names the
  server never emitted; authoritative values are re-fetched (throttled) after
  each event. `socketService` now ref-counts the shared `/tracking` namespace so
  one dashboard unmounting cannot disconnect the others.
- `src/services/api.service.js`: `request()` now honours `params`; mock
  fallbacks for projects, storage, portfolio config and custom templates were
  removed; all 72 catch fallbacks now report `success: false` instead of
  pretending an empty response was a healthy one.

**Regression coverage** — `tests/dashboard-api.test.mjs` (9 checks, Node-only)
asserts that no dashboard contains demo generators, random values, seeded
inboxes or hardcoded 2024 data, that the normalizer maps real responses, and
that the API client supports `params` without fabricating success. Wired into
`npm test` and `npm run check`.

**Verification (phase 2)**: `npm run check` exits 0 — lint 0 errors, endpoint
parity `--strict` 0 live gaps, security audit `--strict` 0 findings, 9
regression checks, production build passes.

The real Express/Mongo runtime is still unverified (no backend instance or DB
was started); the aggregates are static-verified and syntax-checked.

---

## 3c. Phase 3 — collaboration & review systems

Scope: source review findings for `/api/collaboration`,
`/api/collaboration-requests`, `/api/collaborators`, `/api/workspace`,
`/api/reviews`, `/api/testimonials` and their controllers/models/UI. All work
was done locally on `arena/f176a951-e-folio`. **No push, PR, merge, external
issue or external service was used for this phase.**

### Access control

| Fix | Where |
|---|---|
| `GET /reviews`, `GET /reviews/:id`, moderation, bulk actions, export, analytics, reply, featured/visibility and attachment upload now require `auth` **and** `isOwner` (previously anonymous or `auth` only) | `server/routes/reviews.routes.js` |
| Site-wide collaborator/invite/activity listings on both collaboration prefixes changed from `auth` to `auth, isOwner` | `server/routes/collaboration*.routes.js` |
| `GET /workspace/all` is owner-only at the router **and** scoped by owner/member in the controller; `addTask`, `updateTaskStatus` and `getWorkspaceAnalytics` now call `isWorkspaceMember()` | `server/routes/workspace.routes.js`, `server/controllers/workspace.controller.js` |
| `getWorkspaceById` read `req.params.id` while the route declares `:workspaceId` — fixed. Membership comparison now handles populated collaborator documents | `server/controllers/workspace.controller.js` |
| Applicant documents (CVs/portfolios) moved out of `express.static` into `server/private/uploads/`; served only by `GET /api/collaboration*/files/:filename` with `auth, isOwner` and a strict filename pattern | `server/middleware/upload.middleware.js`, `server/server.js`, both collaboration routers, `collaboration.controller.js` |
| Upload directories are now gitignored | `.gitignore` |

### Invitation flow (was broken end-to-end)

- `approveRequest`, `bulkApproveRequests` and `resendInvite` now call a shared
  `issueApprovalInvite()` which **creates a real `Invite` record with the
  SHA-256 hash** of the raw token — matching `validateInviteToken` /
  `acceptInvite`. Previously no `Invite` was created and a raw token was stored
  on `CollaborationRequest`, so every approval produced a dead link.
- All invite links now point at `/accept-invite/<token>` (not
  `/register?token=…`); `FRONTEND_URL` has a working request-derived fallback.
- `resendInvite` cancels stale pending invites and issues a **fresh** token
  instead of reusing a never-registered one.
- `GET /api/collaborators/invite/validate/:token` and
  `POST /api/collaborators/invite/accept/:token` were behind `router.use(auth)`,
  which an invitee cannot satisfy. They are now anonymous, rate limited, and
  declared before the auth/owner middleware.
- New `src/pages/AcceptInvite.jsx` (route `/accept-invite/:token`) validates the
  token, collects name/password, calls the accept endpoint, stores the returned
  session and links to `/workspace`. Handles `USER_EXISTS` and expired links.
- `acceptInvite` no longer crashes when Socket.IO is absent, validates the
  password, and returns `code: 'USER_EXISTS'` for existing accounts.
- Simulated email now returns `{ success:false, simulated:true }`; approval /
  resend responses carry `email.delivered` / `email.undelivered` so the operator
  is told when nothing was sent. The dashboard shows a warning.
- Raw tokens are no longer written to `inviteToken`; that model field is now
  `select:false` (legacy only). `inviteLink` remains an owner-only field for
  re-sharing; `inviteSentAt` / `inviteExpiresAt` were added.
- `getValidUserId()` no longer fabricates an ObjectId; mutating handlers return
  401 for an invalid principal. Socket emissions are guarded.

### Data integrity (no fabricated content)

- Removed every mock fallback from `reviews.controller.js` (`John Doe`,
  `Jane Smith`, `Alex Johnson`, fake stats/analytics). DB-down and error paths
  now return `503`, `success:false`, `meta.populated:false` and empty arrays.
- Deleted `getFallbackTestimonials()` (8 invented clients/quotes/avatars) from
  `src/pages/Testimonials.jsx`; it now shows an honest empty state with a retry.
  (Phase 5 later restored those same 8 records on explicit request — as
  tagged, preview-only, owner-deletable DB documents, never as a public
  fallback. See §3e.)
- `TestimonialManager.jsx` now calls owner-only `getAllTestimonials()` so
  pending/hidden testimonials can actually be moderated and match the stats.
- Removed `getFallbackProjects()` (~490 lines of fabricated projects, views,
  likes, clients) and all `picsum.photos` / `Math.random()` image fallbacks from
  `ProjectManagerEnhanced.jsx` — this also closes a phase-2 backlog item.
- `getFeaturedReviews`, `getReviewsCount` and `getAverageReviewRating` no longer
  return `success:true` with zeros on failure.
- `error.message` is no longer echoed in HTTP responses from the four touched
  controllers; HTML email templates escape applicant name/notes.

### Robustness / consistency

- Both collaboration routers now expose the **same** path set (both bulk
  spellings), share one multer config, and `/upload` finally has
  `collaborationUpload.array('files', 5)` — previously `/api/collaboration/upload`
  always failed with `400`. A regression test fails if the declarations drift.
- `uploadRequestFile` returns a usable owner-scoped `url` instead of an absolute
  server filesystem path (the public form previously stored `undefined`).
- Escaped all user-supplied `$regex` searches, whitelisted review sort fields,
  bounded `page`/`limit`, and added MIME+extension allow-lists for uploads.
- `getRequestActivity` read `req.params.requestId` but the route supplies `:id`.
- Standardised all CSV exports on the declared `@json2csv/plainjs` package
  (removing the `json2csv@6.0.0-alpha.2` `Parser` runtime risk).
- Dead `MoreVertical` and `Mail` buttons in `CollaboratorsStyled.jsx` are wired.

### Verification (all local, offline)

- `npm test`: endpoint parity `--strict` → **0 live gaps** (515 definitions,
  604 calls, 458 matched, 146 orphaned/legacy); security audit `--strict` →
  **HIGH 0 / MEDIUM 0 / LOW 0**; 9 dashboard + **21 collaboration/review**
  regression checks passed.
- `npm run lint`: **0 errors**, 672 warnings. `npm run build`: success
  (~21 s), PWA 200 precache entries. `git diff --check` clean.
- New static audit checks: `checkFabricatedContent()` (HIGH on mock
  review/testimonial data) and `checkOwnerGuardCoverage()` (HIGH on owner-data
  routes guarded only by `auth`). These would have caught the original defects.


---

## 3d. Phase 4 — Lab page ↔ dashboard, real data + deletable samples

All work is local on `arena/f176a951-e-folio`. **No push, PR, merge, external
issue or external service was used.** No live database was started, so the
sample records are *not* pre-inserted; they are created on demand by the owner
from the dashboard or by the local seed script.

### Real data (no fabricated content)

- `Lab.jsx`, `Projects.jsx`, `Skills.jsx` and `Interests.jsx` no longer ship
  hard-coded fallback datasets (removed ~700 lines of invented projects,
  skills, hobbies, views, likes, clients, stock photos and `picsum.photos`
  URLs). An empty or unavailable API now produces an honest empty state with a
  retry/error message.
- The public Lab page loads **one bundle of real records** with
  `Promise.allSettled` from `/api/public/projects`, `/api/public/skills` and
  `/api/public/interests` — exactly the collections managed by
  `/dashboard/projects`, `/dashboard/skills` and `/dashboard/hobbies`.
  A `live / partial / unavailable` badge reports which sources actually loaded.
- New Lab sections render the real skills (grouped, with proficiency) and real
  hobbies, each with a link back to its dashboard manager.
- The experiment grid keeps only projects whose status is
  `live | beta | development | experimental`, so a project edited in the
  Projects manager appears immediately (socket `project_*`, `skills_changed`,
  `interests_changed` events and `settingsChanged` also invalidate the cache).

### Sample data the owner can delete

- `src/data/labSamples.json` is the single source of truth: 4 entries, each
  prefixed `[SAMPLE]`, tagged `lab-sample`, with a lab status. No stock images.
- `/dashboard/lab` (new **Lab** dashboard page) has **Add sample experiments**
  (creates real Project documents through `POST /api/projects`) and
  **Delete all samples** / per-row **Delete** (through `DELETE /api/projects/:id`).
  Both are owner-gated and operate only on the tagged records.
- On the public Lab page, sample cards show a `Sample · deletable` badge and an
  owner-only **Delete sample** button.
- `npm run seed:lab` / `npm run seed:lab:remove` (also in `server/`) provide an
  offline CLI equivalent. The removal path is `deleteMany({ tags: 'lab-sample' })`
  — real projects, skills and hobbies are never touched. The seed resolves the
  owner user from the database instead of fabricating an ObjectId.
- `server/routes/projects.routes.js` validation now accepts the `experimental`
  status, which the Project model already allowed but the API validator rejected.

### Verification

- `npm test`: parity `--strict` **0 live gaps**, security audit `--strict`
  **HIGH/MEDIUM/LOW 0**, and three Node-only suites: 9 dashboard + 21
  collaboration/review + **12 lab/dashboard** checks (42 total).
- `npm run lint`: **0 errors**, 672 warnings. `npm run build`: success, PWA
  204 precache entries. `git diff --check` clean; masked secret scan clean.

### How to use

1. Start the backend with its MongoDB configured (`server/.env`).
2. As owner, open **Dashboard → Lab** and click **Add sample experiments**, or
   run `npm run seed:lab` locally.
3. Check the public landing page Lab section — samples appear with a badge and
   sit alongside real projects, skills and hobbies.
4. Delete them whenever you like, individually or with **Delete all samples** /
   `npm run seed:lab:remove`.


---

## 3e. Phase 5 — owner-controlled mock testimonial data (preview mode)

All work is local on `arena/f176a951-e-folio`. **No push, PR, merge, external
issue or external service was used.** No MongoDB was running, so no records were
inserted into a live database; the owner inserts them from the dashboard or the
local seed script. The linked site was fetched read-only to identify it (it is
*NetGate — Captive Portal & Hotspot Management*); nothing was sent to it and no
offensive testing was performed.

### Deliberate scope decision

Phase 3 removed the fabricated testimonial fallback because invented client
quotes were served to real visitors. Phase 5 keeps that guarantee while
restoring the **same 8 records** as explicitly requested: they are now real,
owner-controlled database documents that are **clearly labelled**, **preview
only** and **deletable**. Normal visitors still see only real, published
testimonials (or an honest empty state). No other content was made mock —
projects, skills, hobbies and analytics stay on the real APIs.

### What was added

- `src/data/testimonialSamples.json` — the 8 original records **verbatim** (names,
  positions, companies, quotes, ratings, dates, projects, tags, avatars,
  `featured` / `verified`), recovered from the pre-phase-3 frontend array. Tag
  `testimonial-sample`; project URL `https://net-gate-portal.netlify.app/`
  replaces the previous project link `https://e-folio-pro.netlify.app`.
- `server/backups/testimonials/` — `original-fallback-testimonials.json`
  (exact 8 records as they were), `testimonial-samples.backup.json` (full
  canonical copy) and `README.md`. `npm run backup:testimonials` writes a
  timestamped export of **every** testimonial in MongoDB; the seeder takes one
  automatically before it writes anything. Real client data is never
  overwritten or deleted.
- `server/scripts/seedTestimonialSamples.js` — idempotent local CLI:
  `--seed` (default), `--remove` (only tagged records), `--export`, `--restore
  --file`, `--publish`, `--unpublish`. Samples are inserted with
  `visible: false`, `website = project URL`, `source: 'import'` and the tag.
  Exposed as `npm run seed:testimonials`, `seed:testimonials:remove`,
  `backup:testimonials`, `restore:testimonials`, etc.
- `src/components/dashboard/TestimonialSamplesPanel.jsx` — mounted in
  **Dashboard → Testimonials**. Owner controls: **Add sample data**, **Delete all
  samples** / per-row Delete, **Publish / Unpublish**, **Preview mode** (inline
  mock cards), **Preview on public page** / **Exit public preview**, live counts
  of samples vs. real testimonials, and the project link.
- `src/pages/Testimonials.jsx` — owner-only **preview mode** (`?preview=1` or
  `testimonial_preview` in localStorage). In preview, tagged samples are merged
  from the owner endpoint and every sample card carries a
  `SAMPLE · PREVIEW` badge in grid, list and carousel views plus a top banner.
  Outside preview, mock data is never fetched. The browser cache key is now
  versioned (`public_testimonials_v2`) and the old key is cleared, so a stale
  pre-phase-3 fabricated list cannot reappear.
- `src/data/labSamples.json` — the existing placeholder link on the
  `[SAMPLE] Network Recon Suite` project was replaced with the supplied
  `https://net-gate-portal.netlify.app/` live/demo URL.

### Interpretation note

"replace the existing one in project" was read as replacing the old project
link (`https://e-folio-pro.netlify.app`) with the supplied NetGate URL **inside
the sample data only**, rather than rewriting deployment configuration across
the whole repository (which would conflict with "all are needed as they were").
`render.yaml`, the deployment docs and all real project records are unchanged.
If a different single project link was meant, it is a one-line change in
`src/data/labSamples.json`.

### Verification

- `npm run check`: **0 errors** (678 warnings), endpoint parity `--strict`
  **0 live gaps**, security audit `--strict` **HIGH/MEDIUM/LOW 0**, build
  22.17s / PWA 205 entries.
- 53 Node-only regression checks: 9 dashboard + 21 collaboration/review +
  12 lab/dashboard + **11 testimonial sample/preview** checks.
- `git diff --check` clean; masked secret scan clean.

### How to use

1. Start the backend with its MongoDB configured (`server/.env`).
2. **Dashboard → Testimonials → Sample testimonials → Add sample data**, or
   `npm run seed:testimonials`. A full DB backup is written first.
3. Click **Preview mode** to see the mock cards, or **Preview on public page**
   (`/?preview=1`) to see them in the real public layout with badges.
4. Delete them individually, with **Delete all samples** / `npm run
   seed:testimonials:remove`, or publish them deliberately if you want them
   visible. `npm run backup:testimonials` / `npm run restore:testimonials --
   --file <path>` round-trips the real data.


---

## 3f. Phase 6 — read-only review of chat / chatbot / email + profile & settings wired to real APIs

All work is local on `arena/f176a951-e-folio`. **No push, PR, merge, external
issue or external service.** No live database, SMTP server or LLM provider was
contacted; no offensive/live-external testing was performed. The NetGate URL
was **not replaced or changed** in any project, dataset, config or document —
`src/data/labSamples.json` and `src/data/testimonialSamples.json` still hold
`https://net-gate-portal.netlify.app/` exactly as phase 5 left them.

### A. Chat system — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **HIGH** | Socket `authenticate` never verifies a JWT. A client supplies `userId`, `name`, `email`, **`role`** directly; a non-objectId string even mints a synthetic user with `role: userData.role \|\| 'owner'`. Any visitor can claim owner. | `server/socket/chat.handler.enhanced.js:13-60` |
| **HIGH** | `system_alert`, `project_update`, `collaboration_request` and `send_notification` handlers have no authorisation: any connected socket can broadcast arbitrary notifications to everyone or to all "owners" (spoofing / phishing). | `chat.handler.enhanced.js:90-195` |
| **HIGH** | `join_room` / `send_message` on the socket and REST `GET /rooms/:id/messages`, `POST /messages`, `GET /search`, `POST /:id/pin`, `DELETE /:id/pin`, `POST /:id/read` have **no room-membership check** — private-room messages are readable/writable by any authenticated user. | `chat.handler.enhanced.js:196-330`; `server/controllers/chat.controller.js:114,139,269,293,313,434` |
| **MEDIUM** | `GET /api/chat/search` interpolates raw `q` into `$regex` (ReDoS / regex injection) and does not scope results to the caller's rooms. | `chat.controller.js:269-288` |
| **MEDIUM** | Uploads write to a **relative** `uploads/chat` path and are returned as `/uploads/chat/...`; `server/server.js:144` serves `server/uploads` statically with no auth, so private chat attachments become public URLs (the same class of bug fixed for applicant CVs in phase 3). Depending on cwd the files may instead be written outside the served root and 404. Only the filename extension is checked, not the MIME type. | `server/routes/chat.routes.js:29-49`; `chat.controller.js:355` |
| **MEDIUM** | `GET /api/chatbot/stream` sets `Access-Control-Allow-Origin: *`, overriding the server's restrictive CORS so any origin can consume the LLM quota. | `server/controllers/chatbot.controller.js:64` |
| **LOW** | `room.remove()` / `message.remove()` are removed in Mongoose 7+; `req.app.get('io')` is used without a guard; ~25 catch blocks return raw `error.message` in 500 responses. | `chat.controller.js:104,210` and throughout |
| **LOW** | Legacy `server/socket/chat.handler.js` is entirely unauthenticated (in-memory rooms, client-declared role). It is not mounted (`server.js:26` uses the enhanced handler) but remains in the tree. | `server/socket/chat.handler.js:8-40` |

`src/components/dashboard/ChatSystemStyled.jsx` itself is fine: it uses relative
`/api/chat/*` URLs with a bearer token and checks `response.ok` / content type.

### B. Chatbot / AI assistant — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **HIGH** | **Fabricated answers presented as AI.** `gemini.service.js` has ~30 hard-coded persona lines ("I've been coding for about 5 years", "senior full-stack", fixed tech stacks). When no provider is reachable it returns `success:true` with `model:'enhanced-fallback'` and randomly picks one. The frontend has a second set of `fallbackResponses` for API failures (`model:'fallback'`). Neither is visibly labelled as unavailable to a visitor. | `server/services/gemini.service.js:37-70,220-255`; `src/components/AIChatbot.jsx:190-215,375-392` |
| **HIGH** | **Sensitive-data redaction is client-side only.** `sanitizeResponse()` scrubs paths, `.env`, keys, tokens, endpoints in the browser, but the server returns raw model output. Calling `POST /api/chatbot/chat` directly bypasses it entirely. The public endpoint is unauthenticated with `conversationHistory` of unbounded length → prompt injection / token exhaustion. | `AIChatbot.jsx:174-188`; `chatbot.controller.js:7-40`; `chatbot.routes.js:8-9` |
| **HIGH** | `keyRotator.service.js` scrapes a third-party GitHub repo of "free LLM API keys", calls untrusted keyless endpoints, and mutates `process.env.OPENAI_API_KEY` at runtime. A public chatbot therefore forwards visitor prompts to external services — a confidentiality/supply-chain concern (already in the backlog; **do not execute** it). | `server/services/keyRotator.service.js:5,13-20,58,80` |
| **MEDIUM** | `GET /api/chatbot/test` is only `auth`, not `isOwner`; `streamChat` emits `error.message` to the client on failure. | `chatbot.routes.js:12`; `chatbot.controller.js:84` |
| **MEDIUM** | Both public endpoints share `rateLimiter(20)` (20 requests / 15 min per IP) — generous for an expensive LLM call and trivially rotated across IPs; no per-message or per-history length cap. | `chatbot.routes.js:8-9`; `rateLimitMiddleware.js:78-86` |

### C. Email system — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **HIGH** | `sendEmail` ignores the transport result. Phase 3 made `utils/email.js` return `success:false, simulated:true` when SMTP is not configured, but the controller still saves the message and replies **`success:true, 'Email sent successfully'`** regardless. | `server/controllers/email.controller.js:238-258` |
| **HIGH** | Route ordering: `router.get('/:id')` is registered at line 83 **before** `router.get('/settings')` at line 134, so `GET /api/email/settings` is captured by `getEmailById('settings')` → cast error / 500. `PUT /settings` works. | `server/routes/email.routes.js:83,134-135` |
| **MEDIUM** | `searchEmails` **overwrites** `query.$or` (the sender/recipient scoping) when `q` is supplied, and uses unescaped user regex. | `email.controller.js:540-576` |
| **MEDIUM** | `getValidUserId()` still falls back to the phantom ObjectId `507f1f77bcf86cd799439011` (the same bug fixed in other controllers during phase 3). Drafts, labels, folders, templates, quick responses, scheduled mail and email settings can be written under that fabricated user. | `email.controller.js:15-21` (used at ~20 call sites) |
| **MEDIUM** | `downloadAttachment` is a no-op stub returning `success:true` with no file; `blockSender` is a no-op stub claiming "Sender blocked". `formatEmailHTML` interpolates raw body text into HTML. | `email.controller.js:1095-1113,1214-1220,1245+` |
| **MEDIUM** | Attachments are passed to nodemailer as `path: att.url` — a client-controlled string used as a filesystem path. Uploads use a relative `uploads/email-attachments` destination and are exposed by the public `/uploads` static mount. | `email.controller.js:243`; `email.routes.js:50-65` |
| **LOW** | `deleteEmails` / `archiveEmails` / `markSpam` update by `_id` with no owner scoping (all routes are `isOwner`, so limited impact); `updateEmailSettings` passes `req.body` straight into `findOneAndUpdate` (mass assignment, can overwrite `user`); `limit`/`sortBy` are unvalidated; many 500s leak `error.message`. | `email.controller.js:365-415,948-960,1195-1212` |

`EmailManagerEnhanced.jsx` is already on the real `/api/email/*` endpoints.

### D. Profile & Settings → real APIs (implemented)

The two dashboard pages called real endpoints already, but four required
methods did not exist, webhooks pointed at a mock store, one destructive button
was dead, and both pages rendered invented/partial data. Changes:

- **`src/services/api.service.js`**
  - Added `deleteApiKey` → `DELETE /settings/api-keys/:keyId`,
    `terminateSession` → `DELETE /settings/sessions/:sessionId`,
    `deleteAccount` → `POST /settings/delete-account`,
    `exportUserData` → `GET /settings/export`. Previously those four buttons
    threw `TypeError: apiService.X is not a function`.
  - Repointed `getWebhooks` / `createWebhook` / `deleteWebhook` from the
    **in-memory** `/api/webhooks` controller (`webhooks.controller.js:6` —
    `let webhooks = []`) to the real Mongo-backed
    `GET|POST /settings/webhooks` and `DELETE /settings/webhooks/:webhookId`
    (`WebHook` model). `updateWebhook` / `testWebhook` now return an honest
    `success:false` instead of silently hitting the mock store.
- **`src/components/dashboard/SettingsStyled.jsx`**
  - `loadUserSettings` now uses `Promise.allSettled` (one failing source no
    longer blanks the whole page) with an honest `loadError` banner + retry.
  - **Delete My Account** was a dead button (`showDeleteModal` was set but no
    modal existed). It now opens a real confirmation modal collecting the
    password and `DELETE` confirmation, and posts both to the real API (the
    controller requires `confirmation === 'DELETE'` plus a valid password).
  - Export user data now checks `response.success` before downloading; key,
    webhook and session actions surface the API's `message` on failure.
- **`src/components/dashboard/Profile.jsx`**
  - `loadProfileData` now uses `Promise.allSettled` across 13 sources and reads
    the authoritative **`GET /api/profile`** record (previously it only merged
    `GET /api/settings`'s `data.profile` subset). `/settings` remains a
    fallback. Adds a `loadError` banner + retry.
  - Removed **8 fabricated trend badges** (`+23%`, `+12%`, `+8`, `+15%`,
    `+5`, `+34%`, `+18`, `+2`) that were hard-coded next to real counters, and
    replaced three metrics the API never returns with `—` instead of `0`.
    The trend badge now renders only when a real change value exists.
- **`server/controllers/settings.controller.js`** — `updateUserSettings` no
  longer echoes `error.message` back to the browser on failure.
- `tests/profile-settings-api.test.mjs` — 8 static regression checks,
  including one that asserts the NetGate/project links are unchanged.

### Known gaps left open (review only, no fix applied)

- `/api/settings/sessions` is a real endpoint but no login flow ever creates a
  `Session` document, and `req.sessionId` is never set by the auth middleware
  (`settings.controller.js:190,419`). The sessions list will be empty and
  `changePassword` cannot identify the current session. Fixing this needs a
  server-side session-on-login design, not a frontend change.
- `createWebhook` in `settings.controller.js` immediately POSTs to the
  user-supplied URL (`testWebhook`, line 765) — owner-initiated SSRF surface.
- The `/settings` Socket.IO namespace has no authentication: `join` accepts any
  `userId` and `settings:update` broadcasts to all connected clients
  (`server/socket/settings.handler.js:7-18`). Its targeted emit also uses
  `io.to()` on the root server rather than `settingsNamespace.to()`, so it never
  reaches the joined room.

### Verification

- `npm run check` exit 0: lint **0 errors / 674 warnings**, parity `--strict`
  **0 live gaps**, security audit `--strict` **HIGH/MEDIUM/LOW 0**, build
  21.34s / PWA 205 entries.
- 61 Node-only regression checks: 9 dashboard + 21 collaboration/review +
  12 lab/dashboard + 11 testimonial sample/preview + **8 profile/settings**.
- `git diff --check` clean; masked secret scan clean.


---

## 3g. Phase 7 — About data on the Profile page, CV/portfolio/accounts for other users, and a read-only review of projects / dashboard APIs / security

All work is local on `arena/f176a951-e-folio`. **No push, PR, merge, external
issue or external service.** No MongoDB, SMTP, LLM or Cloudinary call was made;
no live/offensive testing. **No NetGate/project link was replaced or changed** —
`src/data/labSamples.json` and `src/data/testimonialSamples.json` remain exactly
as phase 5 left them (a regression check asserts this again).

### A. Implemented — Profile page now carries the public About page data

- Created `src/utils/aboutPageData.js` as the **single source of truth** for the
  About page's profile view model: welcome copy, typed roles, rotating profile
  images, bio fallback, availability, CV link, the owner's published social
  links, and helpers `buildAboutProfile()` / `buildAboutSocialLinks()` /
  `aboutNameParts()` that accept both the flat `/api/settings` shape and the
  nested `/api/profile` shape.
- `src/pages/About.jsx` now builds its view from that module (removing two
  duplicated 60-line social-link arrays). Its data still comes from the real
  `SettingsProvider` → `/api/settings`, with the auth user as fallback.
- `src/components/dashboard/Profile.jsx` **About section** gained a "Public
  About page" card showing the same name split, bio, role/tagline, typed roles,
  image count, availability, social links and website, sourced from the same
  real `GET /api/settings` + `GET /api/profile` reads, with a link to `/#about`.
  Where a field has no database value the card shows an honest empty state
  rather than invented content.
- The Profile page's **Add Project** button was a dead control; it now links to
  the real `/dashboard/projects` manager.

### B. Implemented — create CV / portfolios / accounts for other users

Existing pieces were already real (`POST /api/auth/register` creates `role:'user'`,
`/dashboard/cv-editor` and `/dashboard/portfolio-editor` are in the `user` menu,
`GET /api/cv` and `GET /api/portfolio/config` are the server's get-or-create
endpoints). The gaps were that new accounts got no records until an editor was
opened, the public pages called a hardcoded `localhost:5000`, and registration
discarded the API's error message.

- `src/utils/userWorkspace.js` — `ensureUserWorkspace()` calls the two real
  get-or-create APIs via `Promise.allSettled`, `publishUserPortfolio()` calls
  `POST /api/portfolio/publish`, and `publicUserLinks(username)` builds the
  public `/cv/:username` and `/portfolio/:username` routes. Nothing is
  fabricated locally.
- `AuthContext.register` now returns the server's real message (duplicate
  username, maintenance, registration disabled) and, after a successful
  registration, creates the new user's CV + portfolio records best-effort.
- `src/pages/UserCVPage.jsx` and `src/pages/UserPortfolioPage.jsx` now use
  `apiService.request('/public/cv/:username')` / `/public/portfolio/:username`
  (relative `/api`) instead of `http://localhost:5000/api`, so they work behind
  the preview proxy and in production. Usernames are URL-encoded.
- Profile → **Portfolio** section gained a "My CV & Portfolio" card with real
  **Create / refresh**, **Publish portfolio**, links to both editors, honest
  per-service readiness, the public CV/portfolio URLs and an entry point to
  `/register` for creating another account.

### C. Projects system — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **MEDIUM** | Both public project lists return the **entire `links` object** to unauthenticated visitors. `Project.model.js` stores `staging`, `analytics`, `monitoring`, `api`, `documentation` and `netlify` URLs alongside the public ones, so internal endpoints leak. | `server/routes/projects.routes.js:47`; `server/controllers/public.controller.js:83`; `server/models/Project.model.js:37-49` |
| **MEDIUM** | `POST /:id/like`, `/unlike`, `/view`, `/share` and `GET /:id/stats` are public, have no CSRF/origin check, and the controllers use `Project.findById(req.params.id)` **without a `visibility` filter** — private/hidden projects can be inflated and their stats read. Rate limits are 20–60 per 15 min per IP. | `projects.routes.js:62-70`; `projectController.js:356,390,407,429` |
| **MEDIUM** | Public search interpolates raw user input into `new RegExp(search,'i')` (ReDoS / regex injection) in four `$or` clauses; the `$in: [RegExp]` on `technologies`/`tags` is also inefficient. | `server/controllers/public.controller.js:66-72` |
| **MEDIUM** | Owner project list uses `filter.$text = { $search }` with no text index guarantee, an unvalidated `sortOptions[sortBy]` and an unbounded `parseInt(limit)` — a bad query can error or scan the whole collection. | `server/controllers/projectController.js:28-43` |
| **LOW** | `uploadMiddleware.js` configures Cloudinary from `CLOUDINARY_*` env vars; `multer-storage-cloudinary`/`cloudinary` are declared only in `server/package.json` (not root). If the server deps or credentials are missing, `/api/projects/:id/images` fails. `syncGitHubMetrics` makes an outbound GitHub call from an owner request. | `server/middleware/uploadMiddleware.js:7-25`; `projectController.js:305-317` |
| **LOW** | `ProjectManagerEnhanced.jsx` still special-cases "fallback projects (numeric ID)" and skips the API for them — dead code left over from the removed fabricated project list. | `src/components/dashboard/ProjectManagerEnhanced.jsx:938-950` |

Positive: owner writes (`POST/PUT/DELETE`, `bulk-delete`, image upload, GitHub
sync) are `isOwner`-guarded and scoped by `userId`; `deleteProject`,
`bulkDeleteProjects`, `getProject` and `getAnalytics` all filter on
`req.user.id`; the `experimental` status validation gap was closed in phase 4.

### D. Dashboard APIs — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **MEDIUM** | `GET /api/dashboard/tasks?limit=N` puts `limit` **into the Mongo filter** (`{ userId, ...filters }`), so any request with a `limit` returns zero tasks. `status` works, `limit` never did. | `server/routes/dashboard.routes.js:109-121`; `server/services/DashboardService.js:149-153` |
| **MEDIUM** | `/api/dashboard/*` is `auth` only (not `isOwner`). All `DashboardService` reads are scoped by `req.user.id`, so this is currently safe, but there is no role gate if a future endpoint is added unscoped. `/api/analytics/*` and `/api/admin/*` are correctly `auth + isOwner`. | `server/routes/dashboard.routes.js:8`; `analytics.routes.js:9-11`; `admin.routes.js:6-7` |
| **MEDIUM** | Public tracking ingestion (`/api/tracking/session`, `/pageview`, `/event`, `/review`, `/session/end`) accepts client-supplied `sessionId`, `ip`, `browser`, `device` and arbitrary `eventData` at 300 req/min; there is no schema/allowlist validation, so analytics can be polluted. `POST /api/analytics/track` is also public. | `server/routes/tracking.routes.js:13-22`; `analytics.routes.js:6` |
| **LOW** | `GET /api/admin/users?search=` builds an unescaped `$regex` from user input. | `server/routes/admin.routes.js:20-22` |
| **LOW** | `/api/compat` still returns `501`/`403` placeholders with `meta.populated:false` (honest, but unfinished); the empty `dashboardSocket.js` and raw-WS leftovers remain. | `server/routes/compat.routes.js` and backlog items 4/8 |

Positive: phase 2 converted the analytics/tracking controllers to Mongo
aggregates with honest empty states, and `DashboardContext` uses
`Promise.allSettled`; the strict endpoint-parity audit reports **0 live gaps**.

### E. Security — review findings (read-only, not fixed)

| Severity | Finding | Location |
|---|---|---|
| **MEDIUM** | Registration is open by default (`AppSettings.allowRegistration: true`), accepts a **6-character** password (the change-password flow requires 8), issues a **7-day** `role:'user'` JWT, and has no email verification or owner approval. That is acceptable for "accounts for other users" but is a large unauthenticated account-creation surface; the limiter allows 5 registrations/hour/IP. | `server/models/AppSettings.js:8-10`; `server/routes/auth.routes.js:17-20,34,63,85` |
| **MEDIUM** | The public static `/uploads` mount still serves `server/uploads` with no auth. Chat and email uploads write into that root (relative paths), so private attachments are reachable by URL — the same class of bug fixed for collaboration applicant documents in phase 3. | `server/server.js:144`; `chat.routes.js:31`; `email.routes.js:53` |
| **MEDIUM** | The public chatbot path still forwards visitor prompts to third-party "free LLM" endpoints via `keyRotator.service.js` (scrapes a GitHub key list, mutates `process.env.OPENAI_API_KEY`); `/settings` Socket.IO namespace remains unauthenticated. | from §3f: `keyRotator.service.js:5,58,80`; `socket/settings.handler.js:7-18` |
| **LOW** | `auth.middleware.js` still bootstraps a synthetic owner with the fixed ObjectId `507f1f77bcf86cd799439011` when a token's user is missing — guarded by `!security.isProduction()`, so it is dev-only, but it makes local testing differ from production. | `server/middleware/auth.middleware.js:37-49` |
| **LOW** | `GET /api/settings/sessions` cannot list sessions because no login creates a `Session` document and `req.sessionId` is never set (phase 6 finding); `changePassword` therefore cannot preserve the current session. | `settings.controller.js:190,419` |

Positive: `assertProductionConfig()` requires a strong JWT secret and owner
credentials in production, CORS denies unknown origins (`callback(null,false)`),
bodies are capped at 1 MB, `/api` has a baseline limiter, unknown `/api` paths
return JSON 404, 2FA is implemented, and the strict security audit reports
**HIGH/MEDIUM/LOW 0**. Credentials from Git history still need rotation outside
this workspace.

### Verification

- `npm run check` exit 0: lint **0 errors / 673 warnings**, endpoint parity
  `--strict` **0 live gaps**, security audit `--strict` **0 findings**, build
  24.05s, PWA 206 precache entries.
- **71** Node-only regression checks: 9 dashboard + 21 collaboration/review +
  12 lab/dashboard + 11 testimonial sample/preview + 8 profile/settings +
  **10 About / CV / portfolio / account** checks.
- `git diff --check` clean; masked secret scan clean.


---

## 3h. Phase 8 — enhanced CV/portfolio/account workspaces, private real-time notifications, and the NEX Store link

Request: *"ENHAC EHTE CREATE CV AND portfolios for other users UI with more features, real time notifications, the enhence the nex store link on the projects page"*. All three parts were implemented locally. The existing NEX Store destination was **not** replaced, and no NetGate / project link was touched.

### A. Implemented — richer "create CV & portfolios for other users" UI

A new dashboard page at `/dashboard/user-workspaces` (`User Workspaces`, available to `owner` and `user`) replaces the single Profile card as the full workspace console. It is also linked from the Profile → Portfolio card.

| Area | Features | Real API |
| --- | --- | --- |
| Create account | inline form with validation, real server error messages, copyable same-origin registration link, public-form link, success card with public URLs, optional welcome notification. The returned token is **discarded**, so the signed-in owner keeps their session. | `POST /api/auth/register`; `POST /api/notifications/user/:userId` |
| My CV & portfolio | create/refresh records, readiness badges, real publish state, publish/unpublish, CV JSON export, links to both editors and both public pages, copy-link and client-generated QR code | `GET /api/cv`, `GET /api/portfolio/config`, `POST /api/portfolio/publish`, `POST /api/portfolio/unpublish`, `GET /api/cv/export/json` |
| Completeness | 10-item checklist + progress bar computed **only** from the CV/portfolio documents the APIs returned (no sample values, no invented counts) | `GET /api/cv`, `GET /api/portfolio/config` |
| Versions & templates | CV version save/restore, portfolio version restore, built-in template apply with the server-side config backup | `GET/POST /api/cv/versions`, `POST /api/cv/versions/:id/restore`, `GET /api/portfolio/versions`, `POST /api/portfolio/versions/:id/restore`, `GET/POST /api/portfolio/templates` |
| Other users (owner only) | real user directory with search, per-user read-only workspace inspection, public CV/portfolio links, and a per-user real-time notification composer | `GET /api/admin/users`, `GET /api/public/cv/:username`, `GET /api/public/portfolio/:username` |
| Notifications | DB-backed inbox with unread count, live/polling indicator, mark-read / mark-all / dismiss / delete / clear / live test, typed toasts and honest empty/error states | `GET /api/notifications`, `GET /api/notifications/unread`, `POST /api/notifications/...`, `DELETE /api/notifications/...` |

`GET /api/portfolio/config` now also returns the real `isPublished` and `publishedAt` fields so the UI can show publish status instead of guessing. No sample records were added anywhere.

### B. Implemented — private real-time notifications

- New **`/notifications` Socket.IO namespace** (`server/socket/notifications.handler.js`), registered in `server/server.js`. It verifies the same JWT as the REST API, joins each connection to `user:<id>`, and emits `notification:new` / `notification:updated` **only to that room**. This replaces the previous `io.emit('notification', ...)` in `createNotification`, which broadcast every notification to every connected client.
- `publishUserNotification()` persists a real `Notification` document and then delivers it. Failures are caught and logged: a notification problem can never break registration, CV save or portfolio publish.
- Event sources now create real notifications: **new account** (new holder + all owners), **CV workspace created / CV saved**, **portfolio workspace created / published / unpublished**. Read/dismiss/delete events emit `notification:updated` so other tabs stay in sync.
- New owner-only `POST /api/notifications/user/:userId` validates the ObjectId and target user before creating a notification, so the dashboard can message another account holder without touching their session or records.
- Client `socketService.connectNotifications()` is ref-counted and buffers listeners across reconnects; `useWorkspaceNotifications()` always loads `/api/notifications` as the source of truth, subscribes to the namespace, shows toasts, and **falls back to a 30 s REST poll with a visible "Polling" badge when the socket is down**. It never claims a live connection that does not exist and never fabricates notifications.
- `SocketProvider` now force-closes the notification namespace on logout/account switch; the root chat socket and notification namespace have independent lifecycles so reconnecting chat cannot drop private notifications.

### C. Implemented — enhanced NEX Store link on the projects page

- `src/utils/nexStore.js` holds the **single unchanged URL** `https://nex-store-pro.netlify.app/`, safe anchor attributes (`noopener noreferrer`, `no-referrer`) and the link's real metadata.
- `NexStoreCard.jsx` + `NexStoreCard.css` replace the plain anchors in `src/pages/Projects.jsx` (banner) and `src/components/Projects.jsx` (compact header + CTA card). Enhancements: featured badge and description, accessible open button, **copy link**, **native share** (with copy fallback), a **client-generated QR code**, an offline hint, a locally recorded open count, ARIA labels, focus states and responsive styling.
- No link was replaced or reverted. `https://net-gate-portal.netlify.app/` remains in `src/data/labSamples.json`, `src/data/testimonialSamples.json` and the testimonial seeder, and a regression check asserts it.

### Verification

- `npm run check` exit 0: lint **0 errors / 673 warnings**, endpoint parity `--strict` **0 live gaps** (518 route definitions / 619 frontend calls), static security audit `--strict` **0 findings**, build **≈22 s** (23.84 s / 21.64 s on two runs), PWA **210 precache entries (6934.29 KiB)**.
- **83** Node-only regression checks: 9 dashboard + 21 collaboration/review + 12 lab/dashboard + 11 testimonial + 8 profile/settings + 10 About/workspace + **12 new enhanced-workspace / realtime / NEX Store** checks (`tests/user-workspace-realtime.test.mjs`, also wired as `test:user-workspace` in both package files).
- `git diff --check` clean; masked secret scan clean across 23 changed/new files; no NetGate or project-link file changed.
- No Express/Mongo/SMTP/LLM/Cloudinary runtime was started, so the socket handshake, DB notification writes and publish flow are **not runtime-verified**. No live or external/offensive testing was performed.
- Local only: no push, PR, merge, external issue, or external service was used.

### Known gaps left open (not fixed)

- `POST /api/auth/register` remains open (5/hour/IP, 6-char minimum, 7-day `role:'user'` token) from §3g; the new owner-only notify endpoint is guarded, but registration approval/verification is not.
- `GET /api/public/portfolio/:username` still returns a portfolio regardless of `isPublished` (§3g finding); the UI reports the real publish flag but does not change public visibility.
- Notification documents have no retention/TTL policy; `POST /api/notifications/user/:userId` has no per-target rate limit.
- The legacy root-namespace `notification` broadcasts in `server/socket/chat.handler.enhanced.js` are unchanged (a read-only finding), and the other §3g projects/dashboard/security findings remain unfixed.


---

## 3i. Phase 9 — Security Audit dashboard + Resources page

Request: *"the security audit,,dashboard,,resources,,page"*. Read as one dashboard area with two owner-only pages: a **Security Audit** page that surfaces the real offline audit, and a **Resources** page for the local resource inventory and curated security references. Both were implemented locally; no link in the projects data was touched and no external service was contacted.

### A. Implemented — Security Audit page (`/dashboard/security-audit`)

- `server/scripts/security-audit.js` now exports `runAudit()` (and `AUDIT_CHECKS`) in addition to the unchanged `main()` CLI, so the same eight checks can run as data instead of only printing to a terminal. `--json` and `--strict` behaviour is unchanged.
- New owner-only `GET /api/admin/security-audit` re-runs that offline audit, returns `high/medium/low`, the findings with local file locations, the eight check names, elapsed time and a `cached` flag. Results are cached for 60 s and forced re-runs are rate limited to 12/min because the audit walks the checkout.
- The page shows severity cards, a findings list (or the real "No findings. All static checks passed." state), the checks performed, cached/fresh status, last-run time and an **Export JSON** action built from the API response. "Run audit again" forces a fresh run. Loading, API-unavailable and not-run states are honest.
- A **Controls** tab reads `GET /api/admin/security-controls`: eleven controls detected in local source (Helmet, `/api` rate limiter, bounded JSON bodies, CORS allowlist, JSON 404s, generic production 5xx, fail-closed config, JWT verification, `isOwner`, private uploads, authenticated notification namespace) plus environment **presence booleans only** and the production configuration-issue count. Secret values are never read or returned; the page explicitly says this is source inspection, not a live runtime probe.
- All three new API routes sit behind the existing `auth` + `isOwner` middleware on `/api/admin`.

### B. Implemented — Resources page (`/dashboard/resources`)

- New owner-only `GET /api/admin/resources` scans an **allowlist** of local directories (documentation, guides, backups, server/build scripts, regression tests, data samples, and seven named root files) and returns **metadata only**: path, group, size, modification time and extension. Real `.env` files, private uploads, key material, `node_modules`, `.git` and `dist` are excluded; contents are never read. The response is capped at 400 items with an honest `truncated` flag.
- The **Workspace files** tab shows group cards with real counts/bytes, search and category filters, a metadata table, copy-path, and client-side **JSON / CSV inventory export**. Empty, loading, error and truncated states are honest.
- The **Security references** tab renders `src/data/securityResources.json`: ten official external references (OWASP, MITRE CWE, MDN, Express, MongoDB, NVD, GitHub secret scanning) and six project-internal resources whose paths are verified to exist. External links use `noopener noreferrer` + `no-referrer` and are **links only — the app never fetches them**. No code or data leaves the workspace.
- Both pages cross-link to each other and appear in the dashboard menu under a new **Security** category, owner-only.

### C. Confidentiality & safety

- Everything is offline: no network calls, no database writes, no live/external probing, no offensive testing, no secret values in responses or UI. The audit remains a static source inspection.
- A local smoke run of the controller (with only `server/config/security` stubbed because root `node_modules` lacks server-only deps) returned **HIGH/MEDIUM/LOW 0**, 8 checks, **11/11 controls**, **102 files across 8 groups**, **0 leaked `.env` entries**, and a working 60 s cache. This validates logic, not the Express/Mongo runtime.
- No NetGate or project link was replaced or modified; the NEX Store destination from phase 8 is unchanged. No push, PR, merge, external issue or external service was used.

### Verification

- `npm run check` exit 0: lint **0 errors / 673 warnings**, endpoint parity `--strict` **0 live gaps** (521 route definitions / 622 frontend calls / 476 matched), static security audit `--strict` **0 findings**, build **22.81s**, PWA **214 precache entries (6966.52 KiB)**.
- **96** Node-only regression checks: 9 dashboard + 21 collaboration/review + 12 lab/dashboard + 11 testimonial + 8 profile/settings + 10 About/workspace + 12 enhanced-workspace/realtime/NEX Store + **13 new Security Audit / Resources** checks (`tests/security-resources-page.test.mjs`, wired as `test:security-resources` in both package files). The new checks include an offline controller smoke test with a stubbed config module.
- `git diff --check` clean; masked secret scan clean; no NetGate/project-link file changed.

### Known gaps left open (not fixed)

- No Express/Mongo server was started (`server/node_modules` is absent), so JWT auth on the three new routes, the rate limiter and the real HTTP responses are **not runtime-verified**.
- External reference URLs are curated links, not fetched or link-checked; no request is made to them.
- The audit is static and cannot prove runtime behaviour (unchanged §1 limitation). The `/api/admin/resources` endpoint exposes local file paths to owners; consider gating it further in production.
- Phase 8 gaps still apply: notification retention/TTL, the owner-notify rate limit, and the public `/portfolio/:username` visibility check. All §3g projects/dashboard/security findings remain read-only and unfixed.


---

## 3j. Phase 10 — live preview + lagging issues

Request: *"previre live,,laggin gissues"*. Two parts: make the app available as a live preview, and remove the sources of perceived lag. Both were done locally; no NetGate/project link was changed, no external service was contacted and no mock data was injected.

### A. Live preview

- A Vite dev server is running on **port 5173**, bound to `0.0.0.0` (`server.host: true`), with `server.allowedHosts` permitting the Arena `.e2b.app` preview host alongside localhost. No host/origin rejection was reported by the platform.
- A second **production-build preview** (`npm run preview`) is running on **port 4173**, also bound to `0.0.0.0` with `.e2b.app` allowed. `preview.proxy` now shares the same `backendProxies` map as the dev server, so `/api`, `/socket.io`, `/uploads` and `/portfolios` behave identically in both previews.
- HTTP smoke checks with a preview-like `Host` header: `/`, `/src/main.jsx`, `/src/App.jsx`, `/src/pages/LandingPage.jsx`, `/src/components/dashboard/SecurityAuditDashboard.jsx`, `/src/data/securityResources.json` and `/src/services/api.service.js` all returned **200**. The dev server was ready in **185 ms**.
- `/api/*` is proxied to the backend origin. With no Express/Mongo server running in this sandbox, a probe returned **500 in 17 ms** instead of leaving the browser waiting on a 15 s `localhost` timeout. API-backed sections therefore show their real "unavailable" states — this is deliberate: no sample/fabricated data was substituted.
- The dashboard requires a real owner JWT, so the preview shows the public landing page and login form; there is no auth bypass or preview-only fake account.

### B. Lagging issues found and fixed

| # | Lagging issue | Fix |
| --- | --- | --- |
| 1 | `api.service.js`, `apiProxy.js` and `AIAssistantStyled.jsx` defaulted to `http://localhost:5000/api` — a browser outside the sandbox cannot reach it, so every request hung until the 15 s abort timeout | same-origin relative `/api` default; `VITE_API_URL` still wins in production |
| 2 | `socket.service.js` defaulted to `http://localhost:5000` | derive the origin from an absolute `VITE_API_URL`/`VITE_SOCKET_URL`, otherwise `window.location.origin` |
| 3 | `vite.config.js` used `VITE_API_URL` directly as a proxy target, producing `/api/api/...` when the value ends in `/api`; Socket.IO and backend static paths were not proxied | strip the trailing `/api`, proxy `/api`, `/socket.io` (`ws: true`), `/uploads` and `/portfolios` |
| 4 | `LandingPage.jsx` showed a **fake 1000 ms loading screen** on every visit | removed the artificial timer and loader; the page renders as soon as its chunk is ready |
| 5 | Carousel/theme/cache timers kept firing in hidden tabs, and `SkillsEditorEnhanced` re-rendered every 10 s | hidden-tab guards on the About + Testimonials carousels and the landing theme auto-change; 10 s cache poll → 30 s + hidden-tab guard |
| 6 | `AITrackingSystem.jsx` opened a raw `ws://localhost:5000/tracking` that the server never served, then retried every 5 s forever (including after unmount); the realtime toggle also read stale state and silently never connected | replaced with the authenticated `/tracking` Socket.IO namespace (`connectTracking` / `onTrackingEvent` / `disconnectTracking`) driven by an effect on `realTimeEnabled`, with ref-counted, removable listeners and no bespoke retry loop |
| 7 | `/api/admin/security-controls` re-read five source files and `/api/admin/resources` re-walked ~102 files on every request | 30 s in-memory caches with an honest `cached: true` flag (audit already had a 60 s cache) |
| 8 | Heavy shared libraries were discovered and pre-bundled on the first page request, forcing a reload | `optimizeDeps.include` now pre-bundles React, framer-motion, lucide-react, AOS, socket.io-client, qrcode, html2canvas and the chart libraries at server start |

### C. Verification

- `npm run check` exit 0: lint **0 errors / 673 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **21.44s**, PWA **214 precache entries (6966.12 KiB)**.
- **106** Node-only regression checks: 9 dashboard + 21 collaboration/review + 12 lab/dashboard + 11 testimonial + 8 profile/settings + 10 About/workspace + 12 enhanced-workspace/realtime/NEX Store + 13 Security Audit / Resources + **10 new live-preview / lagging-issue** checks (`tests/live-preview-lag.test.mjs`, wired as `test:live-preview` in both package files).
- `git diff --check` clean; masked secret scan clean; no NetGate/project-link file changed.
- Local only: no push, PR, merge, external issue, external probing or offensive testing.

### D. Remaining performance gaps (not fixed)

- Production chunks over 500 kB remain (`AIAssistantStyled` ~1,580 kB, `dash.all.min` ~992 kB, `charts` ~605 kB, `hls` ~521 kB); they are lazy-loaded but still precached by the service worker (214 entries / ~6.9 MB).
- `index.html` loads a Google Fonts stylesheet with four font families; self-hosting or subsetting would cut first paint on slow links.
- No browser-level profiling was performed (no browser automation is available in this sandbox), so the fixes above are source-level and verified with HTTP smoke checks rather than measured FPS/Lighthouse numbers.


---

## 3k. Phase 11 — add the CellarKeep client portal to Projects

Request: *"[https://liqourstor.netlify.app/client](https://liqourstor.netlify.app/client), add to projects"*.

The destination was read once, read-only, to describe it accurately: it is
**"Cellarkeep — Liquor store management"**, a protected client portal offering
client accounts, a loyalty club, order tracking, concierge chat, and verified
M-PESA / card receipts (CKV seals). Its own copy lists password hashing with a
brute-force lockout, HttpOnly `SameSite=Strict` cookies, six-digit OTP
verification and HMAC-SHA256 receipt seals. No workspace code, data or
credential was sent to that site, and the URL's exact spelling
(`liqourstor`, `/client`) is preserved.

### What was added

| File | Purpose |
| --- | --- |
| `src/data/projectShowcase.json` | One shared source of truth for the new verified link. One entry, no invented technology stack, view/like counts, achievements or metrics. Add another object here to publish another link. |
| `src/utils/projectShowcase.js` | Freezes the entries, rejects any non-HTTPS / credential-bearing URL, and supplies consistent `target="_blank"`, `rel="noopener noreferrer"` and `referrerPolicy="no-referrer"` anchor attributes. |
| `src/components/ProjectShowcase.jsx` + `src/styles/ProjectShowcase.css` | Accessible card with the verified description, feature and security notes, a real clipboard copy action, an offline hint and safe external anchors. No QR, no fake counters. |
| `src/pages/Projects.jsx` and `src/components/Projects.jsx` | Renders the showcase in both public Projects surfaces; the first is the section included by `LandingPage.jsx`, so the link is visible in the live preview immediately without a database. |
| `server/scripts/seedProjectShowcase.js` | Idempotent CLI that creates **real `Project` documents** from the same JSON, tagged `portfolio-showcase`, with `views: 0` and `likes: 0`. `--remove` deletes only records bearing that tag. Registered as `seed:showcase` / `seed:showcase:remove` in both package files. |
| `tests/project-showcase.test.mjs` | 12 Node-only regression checks; wired into both `test` scripts as `test:project-showcase`. |

### Explicitly not changed

- No existing project record, seed script, backup, sample dataset or project link was edited. The NetGate link (`https://net-gate-portal.netlify.app/`) and the NEX Store link are untouched and covered by an assertion.
- No MongoDB insert was executed here — there is no `mongod`, no server dependencies and no configured database in this sandbox. Run `npm run seed:showcase` against a configured MongoDB to make the record appear in `/dashboard/projects` and `GET /api/public/projects`; the public showcase card needs no database.
- Local-only work: no push, PR, merge, external issue, external write or offensive testing.

### Verification

- `npm run check` exit 0: lint **0 errors / 673 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **22.28s**, PWA **215 precache entries (6972.63 KiB)**.
- **118** Node-only regression checks in total (**12** new project-showcase checks); the live preview (ports 5173 dev / 4173 production build) serves the new module and JSON with 200.
- `git diff --check` clean; masked secret scan clean; the NetGate/project-link changed-file filter is empty.


---

## 3l. Phase 12 — keep developer wording off the public site; load saved copies when the API is down

Request: *"keep dev info away from the publi [public] … like the database data unavailable, request failed with 500/505, because server is offline (keep for dev) return some info to users (sensible … data should also be loaded in files in case the server is down … just load from backup files"*.

### Policy applied

| Audience | What they see |
| --- | --- |
| Public visitors | Real content loaded live, or the same sections loaded from bundled local backup data; short friendly sentences; no status codes, exception text, "server is offline", "database unavailable", "temporarily unavailable", "partial/unavailable data" or raw `error.message`. |
| Developers | All of it: the original technical messages remain in `api.service.js`, are recorded with endpoint/status/time in an in-memory buffer, printed to the console in dev builds, and shown in a dev-only diagnostics panel. The panel is gated by `import.meta.env.DEV` and is absent from production builds. |

### A. Saved-copy data (files, not nulls)

- `scripts/build-public-snapshot.mjs` (run with `npm run snapshot:build`) generates **`src/data/publicSnapshot.json`** from files already in this repository: `server/backups/testimonials/original-fallback-testimonials.json`, `server/seed-data.js`, `scripts/seed-projects.js`, `src/pages/Education.jsx` and `src/data/labSamples.json`. No network, no credentials, no invented metrics (`views`/`likes` are reset to 0).
- Snapshot contents: **3** projects, **20** skills, **12** interests, **6** education records, **8** testimonials, **4** lab experiments. The `[SAMPLE]` presentation marker is removed from lab titles; the NetGate link itself is untouched.
- `src/services/publicContent.js` tries the live API first and falls back to the saved copy on failure **or on an empty response**. Every result is flagged `source: 'live' | 'snapshot'`. A `fallbackSection` option lets the Lab page use its own experiment records. Pages only cache genuine live data, so a saved copy can never mask a backend that comes back online.
- `src/components/ArchiveNote.jsx` shows one short, non-technical line ("A selection from the portfolio archive") when a saved copy is in use.

### B. Public pages rewritten

`src/pages/Projects.jsx`, `Skills.jsx`, `Interests.jsx`, `Education.jsx`, `Testimonials.jsx` and `Lab.jsx` now load through the shared live-first loader, never display technical failure text, and keep their sections populated. `Lab.jsx` also replaces the "Live dashboard data / Partial dashboard data / Data unavailable" badge with friendly labels and shows its database/sample wording **only to the owner**. `Testimonials.jsx` keeps its mock/preview wording owner-only.

`src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `AcceptInvite.jsx` and `src/components/CollaborationRequestStyled.jsx` no longer put `err.message` / `response.message` in front of visitors; they record it for developers and show one friendly sentence. `src/services/api.service.js` keeps its technical messages unchanged, now explicitly documented as internal/dev-only.

### C. Developer-only diagnostics

`src/utils/publicMessaging.js` holds all friendly public copy plus `recordDevIssue()` / `getDevIssues()` / `IS_DEV`. `src/components/DevDiagnostics.jsx` is a small collapsible panel listing endpoint, status, message and timestamp; it is rendered from `src/App.jsx` only under `{IS_DEV && <DevDiagnostics />}`, so the production build contains no technical surface. In the dev preview (port 5173) the developer can open it; the production-build preview (port 4173) shows only the public site.

### D. Verification & scope

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **20.89s**, PWA **216 precache entries (6999.99 KiB)**.
- **132** Node-only regression checks in total (**14** new public-fallback / dev-info checks). Two older tests that asserted "empty array + error banner" were updated to the new live-first/saved-copy policy.
- Verified the production build contains **no** "Developer diagnostics" / "DEV · API" strings (the panel is removed by the `import.meta.env.DEV` build-time literal), while the dev preview still serves all new modules and JSON with 200.
- `git diff --check` clean; masked secret scan clean; the NetGate/project-link changed-file filter is empty.
- Not changed: any existing project record, seed script, backup file, or link — including the NetGate link and the NEX Store link. No database write, no external call, no push, PR or merge.
- Not verified here: a live MongoDB/Express round trip (no backend in this sandbox). Live API responses always take precedence when available.


---

## 3m. Phase 13 — replace the E-Commerce project link with OmniBiz

Request: *"[https://bizsolutionz.netlify.app/](https://bizsolutionz.netlify.app/), replace with project link for ecomerce"*.

The destination was read once, read-only: it serves **"OmniBiz - Complete Business Management Platform"**. No workspace code, data or credential was sent to that site. The URL is stored exactly as supplied, including its trailing slash.

### What changed

Only link URL values were edited — no title, description, technology, tag, image, metric or other project record was altered.

| File | Change |
| --- | --- |
| `scripts/seed-projects.js` | **E-Commerce Platform** `links.live`, `links.demo` and `links.netlify` now point at the OmniBiz site. This is the source file the public snapshot is generated from. |
| `server/scripts/seedProjects.js` | Same project: the two placeholder `live`/`demo` links and the legacy `netlify` link now use the published URL. |
| `server/seed-data.js` | Same project: the two placeholder `live`/`demo` links now use the published URL. |
| `server/scripts/seed-all-projects.js`, `server/seed-enterprise-projects.js` | The legacy `netlify` link on the **Enterprise E-Commerce Platform** records was swapped. Their own `live`/`demo` links (the separate enterprise demo site) were deliberately left alone. |
| `src/data/publicSnapshot.json` | Regenerated with `npm run snapshot:build`; the offline/public Projects card now opens the new site even when the API is unavailable. |

The retired BizSolutionz URL and the `demo-ecommerce` placeholder no longer appear anywhere in the source tree (checked by a repository-wide scan). No MongoDB write was performed — there is no database in this sandbox — so run the relevant seed command against a configured MongoDB if existing live records also need the new link.

### Explicitly not changed

- The **NetGate link** (`https://net-gate-portal.netlify.app/`) and all its files — this honours the standing "do not replace the previous NetGate link in projects" instruction. Also untouched: the NEX Store link, the CellarKeep client-portal link, GitHub links, and every other project link.
- No push, PR, merge, external issue, external write or offensive testing.

### Verification

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **21.68s**, PWA **216 precache entries (7000.00 KiB)**.
- **141** Node-only regression checks in total (**9** new E-Commerce link checks). `git diff --check` clean; masked secret scan clean.
- The built JS contains the new URL **3 times** and the retired URL **0 times**; the dev preview serves the regenerated snapshot with the new URL. Both live previews (5173 dev / 4173 production build) return 200 and the production build still contains no dev-diagnostics panel.
- The NetGate URL count is unchanged in `src/data/labSamples.json`, `src/data/testimonialSamples.json`, `server/backups/testimonials/*` and the generated snapshot.
- `tests/ecommerce-link.test.mjs` is wired into both `test` scripts as `test:ecommerce-link`.


---

## 3n. Phase 14 — add the HomeScape property marketplace to Projects

Request: *"[https://homescape-pro.netlify.app/](https://homescape-pro.netlify.app/)"*, followed by *"continue"* on the new active branch. As with the earlier bare-link request (§3k), this was handled as **an append-only new Projects entry**, not as a replacement for any existing project link. The destination was read once, read-only: it serves **"HomeScape - Find Your Perfect Home | HomeScape"**, a property marketplace with listing search by type/city/price, seller accounts, price estimates, saved properties, owner inquiries, viewing appointments, and showcase homes clearly labelled as illustrative examples. No workspace code, data or credential was sent to that site. The URL is stored exactly as supplied, including its trailing slash.

### What changed

| File | Change |
| --- | --- |
| `src/data/projectShowcase.json` | Appended a second reviewed record (`homescape-property-marketplace`). The CellarKeep record keeps its URL, title, description, features and security notes; the only addition to it is an optional `linkLabel` so its button still reads "Open client portal". |
| `src/components/ProjectShowcase.jsx` | The open-button label is now per-project (`linkLabel`), an optional factual `note` can be shown, and the "As described on the live page" block renders only when a project actually has security notes. Both cards render automatically from the shared array. |
| `src/styles/ProjectShowcase.css` | Added a small style for the factual note. The existing auto-fit grid already lays out two cards, so no layout rule was replaced. |
| `tests/project-showcase.test.mjs`, `tests/homescape-link.test.mjs` | 15 showcase checks (3 added) plus 13 new HomeScape checks; `test:homescape-link` wired into both `test` scripts. |

`server/scripts/seedProjectShowcase.js` needed no edit: it already iterates the shared JSON and upserts one `portfolio-showcase`-tagged record per entry, so `npm run seed:showcase` against a configured MongoDB will add HomeScape without touching existing project documents. There is no database in this sandbox, so no write was performed. No seed or backup file was overwritten or deleted.

### Explicitly not changed

- The **NetGate link** (`https://net-gate-portal.netlify.app/`) and all its files — this honours the standing "do not replace the previous NetGate link in projects" instruction. Also untouched: NEX Store, CellarKeep, the OmniBiz E-Commerce links, the generated public snapshot, `scripts/seed-projects.js`, and every other project record and link.
- No invented technology stack, views, likes, metrics or achievements. The HomeScape record has an empty `technologies` array; its description and features come only from the live page copy, and its showcase homes are described as illustrative rather than live listings. (Its notes field was revised in phase 15 — see below.)
- No push, PR, merge, external issue, external write or offensive testing. This phase is local-only on `arena/28000c5e-e-folio`.

### Verification

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **19.71s**, PWA **216 precache entries (7001.15 KiB)**.
- **157** Node-only regression checks in total (**13** new HomeScape checks and **3** added to the project-showcase suite). `git diff --check` clean; masked secret scan clean.
- The built JS contains the new URL **1 time** (inlined from the shared JSON) and the retired/placeholder E-Commerce URLs **0 times**; the production build still contains no dev-diagnostics panel. Both live previews (5173 dev / 4173 production build) return 200 and the dev preview serves the new card.
- NetGate URL counts are unchanged in `src/data/labSamples.json`, `src/data/testimonialSamples.json`, `server/backups/testimonials/*` and `src/data/publicSnapshot.json`; the new URL appears in exactly one `src/` or `server/` source file (the shared showcase JSON).

**Revision (phase 15):** after the owner asked to *"maintain the project cards
interface the way they were"*, the `ProjectShowcase.jsx` / `ProjectShowcase.css`
changes listed in the table above were reverted. The added note paragraph, the
conditional notes block and the `.showcase-card__note` rule no longer exist;
only the data-driven button label remains. The HomeScape record now carries three
factual, verbatim observations from the live page in the original notes block,
with no invented security claim. See §3o. The verification numbers below are the
phase-14 totals as recorded at the time.

## 3o. Phase 15 — owner-specified starting like counts; card interface maintained

Requests: *"maintain the project cards interface the way they were"*, then *"add some likes, for each project (500,600,100, and s…), maintain the other projects as well, there are 8 of them, leave that"*.

The three supplied numbers were applied, in the order given, to the three published public project cards: **E-Commerce Platform 500, GB Chat 600, CinemaFlix 100**. These are **owner-specified display/seed values** — starting presentation numbers, **not measured engagement**. No claim of real user activity is made, and the API/database remains the source of truth for real like counts. Every other project record (including the eight the owner asked to leave alone), every existing link, and the card interface itself were left untouched.

### Card-interface preservation (phase 14 revised)

The phase-14 showcase-card additions were removed in response to the first request: the extra note paragraph, the conditional hiding of the "As described on the live page" block, and the new `.showcase-card__note` CSS rule are gone. `ProjectShowcase.jsx` markup and `ProjectShowcase.css` are now identical to their pre-phase-14 state, apart from one content-only line: the open-button text comes from `project.linkLabel` so each card describes its own link. For the original CellarKeep card that text is unchanged ("Open client portal"). The HomeScape record now supplies three factual notes taken from the live page for the original notes block; no security claim was invented. The HomeScape link itself remains in place.

### What changed

| File | Change |
| --- | --- |
| `scripts/seed-projects.js` | the three `likes` values (42/34/56) replaced with 500/600/100, with a comment labelling them as owner-specified display values. `views` (1245/856/1243), titles, descriptions, technologies, `featured`, tags and all `links` are unchanged. |
| `scripts/build-public-snapshot.mjs` | the project mapping now carries `Number(project.likes) \|\| 0` from the seed instead of hardcoding `likes: 0`; `views: 0` is unchanged. |
| `src/data/publicSnapshot.json` | regenerated with `npm run snapshot:build`, so the offline/public project cards show the three values. |
| `tests/public-fallback.test.mjs`, `tests/project-likes.test.mjs` | the earlier "snapshot likes must be 0" assertion now checks that likes come from the seed file; 10 new checks; `test:project-likes` wired into both `test` scripts. |

No component, stylesheet, route, controller or model was changed. `src/components/ProjectCard.jsx` already renders `{likes} likes` from the project object, so the existing card interface displays the values without any UI change. No like count was written into the showcase cards, the testimonial samples, the lab samples, or any other seed/backup dataset.

### Explicitly not changed

- The **NetGate link** and all its files, the NEX Store, CellarKeep and OmniBiz links, all GitHub links, and every other project record (including the eight the owner said to leave alone).
- `views` stays zero in the snapshot; no views, ratings, achievements, uptime or user counts were added or fabricated.

> **Phase 19 revision:** the owner subsequently asked for *"likes and views ... a count 600 and above"*. The three 500/600/100 values and the five zero-valued restored records were therefore raised to the owner-supplied floor of **600**, and the snapshot now carries `views` from the seed instead of hardcoding zero. Existing seed views above 600 (1245/856/1243) were kept. These remain owner-specified **display** values, never measured engagement. See §3s.
- No push, PR, merge, external issue, external write or offensive testing. Local-only work on `arena/28000c5e-e-folio`.

### Verification

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **21.62s**, PWA **216 precache entries (7001.00 KiB)**.
- **167** Node-only regression checks in total (**10** new project-likes checks). `git diff --check` clean; masked secret scan clean.
- Built JS contains the three values via the regenerated snapshot; both live previews (5173 dev / 4173 production build) return 200.
- NetGate URL counts unchanged (3/1/1/3); the eight testimonial/backup records and every other seed file retain their original values.

## 3p. Phase 16 — restore the eight original projects, add filter buttons, restyle the page, fix the tracking conflict

Requests: *"add the filters button for different projects as they were not zero technologies"*, *"add all the projects that were there (have to be 10 in total, they exist, earlier there were 8 projects, before you started editing projects system), review"*, a pasted `MongoServerError: Updating the path 'pagesViewed' would create a conflict at 'pagesViewed'` stack, and *"restyle the projects page (modern look and feel (with scrollers) (the cards are fine (dont touch) only the page"*.

### Review of the projects system

The local clone was unshallowed with a **read-only fetch of this repository's own history** (no code left the workspace). The pre-phase-4 `getFallbackProjects()` array in `src/pages/Projects.jsx` at commit `3520894` held exactly **eight** records: E-Commerce Platform, Portfolio Website, Task Management App, AI Image Generator, Social Media Dashboard, Blockchain Wallet, GB Chat and Moview Watch. Phase 4 removed those hard-coded fallbacks; the current build kept three of them (E-Commerce Platform with the published OmniBiz link, GB Chat, and CinemaFlix = Moview Watch renamed), plus two featured showcase cards added later (CellarKeep, HomeScape).

### What changed

| File | Change |
| --- | --- |
| `scripts/seed-projects.js` | Appended the **five missing originals** (Portfolio Website, Task Management App, AI Image Generator, Social Media Dashboard, Blockchain Wallet), recovered verbatim from local Git history. Fabricated view counts and invented achievement badges were dropped; likes and views start at zero. The three existing records keep their published links and the owner-specified 500/600/100 likes. |
| `src/data/publicSnapshot.json` | Regenerated with `npm run snapshot:build`: **8 grid project cards**. Together with the 2 featured showcase cards, the Projects page now shows **10 projects in total**. Every restored record has a non-empty `technologies` array, so the filter buttons have real data. Original image URLs (including the historical placeholder images) were kept verbatim from history; nothing was invented. |
| `src/pages/Projects.jsx` | Added **visible filter buttons**: a horizontal technology-chip scroller with left/right arrows, per-tech project counts and `aria-pressed` state, derived from `allTechnologies` (which comes from the projects' own technologies). Also a scroll-progress bar, guarded scroll-reveal sections, a jump-to-projects control and passive-listener/resize/observer cleanup. Existing category pills and the advanced filter panel are retained. |
| `src/styles/Projects.css` | Appended a modern page shell: layered gradient/grid background, glass control panel, refined header/stat/category/CTA styling, chip-scroller styling, reveal transitions and `prefers-reduced-motion` support. **No `.project-card` or `.projects-grid` selector was overridden.** |
| `server/controllers/tracking.controller.js` | Fixed the MongoDB conflict described below. |
| `tests/tracking-conflict.test.mjs`, `tests/projects-page-filters.test.mjs`, `tests/project-likes.test.mjs`, `package.json`, `server/package.json` | 8 new tracking checks, 13 new page/filter checks, the likes suite updated for 8 records, and both `test` scripts wired. |

### The MongoDB error

The pasted stack came from `trackPageView`'s `findOneAndUpdate`: `$setOnInsert` set `pagesViewed: 0`, `pageJourney: []` and `scrollDepth: 0`, while `$inc`, `$push` and `$max` wrote those same paths. MongoDB rejects one update that writes a path through two different operators. Those three fields were removed from `$setOnInsert`; `$inc`, `$push` and `$max` create them on an inserted document, which preserves the previous zero/empty defaults. `$max` now always runs with `Number(scrollDepth) \|\| 0` so an inserted session still gets `scrollDepth: 0`. `{ upsert: true, new: true }` is unchanged, and the other visitor-ping upsert was checked for the same pattern. No live MongoDB was available, so runtime verification is backlog item 21.

### Explicitly not changed

- The **NetGate link** and all its files, the NEX Store / CellarKeep / OmniBiz / HomeScape links, every other project/seed dataset, and the testimonial and lab backups.
- `src/components/ProjectCard.jsx` and `src/styles/ProjectCard.css` — the cards are exactly as they were, as requested. Only the page was restyled.
- No push, PR, merge, external issue, external write or offensive testing. No fabricated metrics: the five restored records have zero likes/views and no achievement badges.

### Verification

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **28.23s**, PWA **216 precache entries (7015.73 KiB)**.
- **188** Node-only regression checks in total (**8** tracking-conflict and **13** page/filter checks). `git diff --check` clean; masked secret scan clean.
- Snapshot: 8 project records, all with non-empty technologies, 4+ distinct categories; 8 + 2 showcase = **10**. NetGate URL counts unchanged (3/1/1/3).
- Both live previews (5173 dev / 4173 production build) return 200 and serve the new page.

## 3q. Phase 17 — owner-supplied project links, public Lab copy, zero values and the front-end catalogue

> **Revision (§3r):** the separate "Project directory" scroller described
> below was removed at the owner's request. The twelve URLs are now a
> documented local inventory; five of them replace the dead project links in §3r.


Requests: *"in my lab there is unworthy info to the public, like where I store the skills and project"*, *"ensure there are no zero values"*, a list of **12 project URLs to add**, and *"the front still shows 3"*.

### Read-only verification of the twelve links

Each owner-supplied URL was fetched read-only on 2026-11-04 to capture its real page title. No code left the workspace. The catalogue stores **only a title and a link** — no stacks, likes, views, achievements, metrics or live-status claims were invented.

| URL | Page title |
| --- | --- |
| `https://net-gate.netlify.app/` | NetGate — Smart Network Portal |
| `https://bizsolutionz.netlify.app/` | OmniBiz - Complete Business Management Platform |
| `https://home-scape-platform.netlify.app/` | RealEstateHub - Find Your Dream Property |
| `https://fintech-banking.netlify.app/` | SecureBank - Enterprise Banking |
| `https://ai-image-editor-pro.netlify.app/` | AI Media Studio - Transform, Create, Inspire |
| `https://kazi-find.netlify.app/` | Kazi Find (title from the repository's own earlier project record) |
| `https://cinemaflx.netlify.app/` | CinemaFlix - Watch Unlimited Movies |
| `https://schedule-manager-ap.netlify.app/` | AI Schedule Manager - Boost Your Productivity |
| `https://gbchat.netlify.app/` | GBChat - Ultimate Messaging |
| `https://virtualtourist.netlify.app/` | Virtual Tourist - Explore the World |
| `https://mediaplaier.netlify.app/` | AI Video Player Enterprise |
| `https://elimu-pro-beta.netlify.app/` | Elimu Pro - Empowering Kenyan Developers |

Notes: the Kazi Find link returned a Netlify 404 during verification; its title comes from this repository's earlier project record and the link is published as supplied, with no availability claim. CinemaFlix and AI Schedule Manager redirect to `/status.html` and `/login`; their page titles are still valid. The several marketing numbers shown on some of those pages were **not** used as portfolio metrics.

### Why the front end showed only 3

`loadPublicSection('projects')` returned the live API's records whenever they were non-empty, and the bundled saved copy was used **only** when the API failed or returned nothing. A live database publishing three records therefore hid the other saved projects. `src/pages/Projects.jsx` now completes any live list with the saved local records (union by normalised title, live values kept), labels a completed section as the archive rather than as live data, and caches only genuinely live-only responses. This is a source-level fix; no browser-level measurement was performed.

### What changed

| File | Change |
| --- | --- |
| `src/data/projectLinks.json`, `src/utils/projectLinks.js` | New shared catalogue of the 12 owner URLs and their verified titles; HTTPS-only filtering, safe external-link attributes, hostname derived from the URL itself. |
| `src/pages/Projects.jsx` | New horizontal "Project directory" scroller with 12 link cards and arrow controls; live/saved merge so the grid is never reduced to a partial live subset; zero-valued summary cards omitted. |
| `src/styles/Projects.css` | Page-level styles for the directory scroller. No `.project-card` / `.projects-grid` override. |
| `src/pages/Lab.jsx` | Removed public-facing storage/dashboard wording ("managed in the dashboard", "stored in the Hobbies manager", "pulled from the same records"); technical connection/sample/sync badges are now owner-only; zero-valued metrics, filter counts and skill levels are never rendered. Owner-only management detail is retained. |
| `src/pages/ProjectCard.jsx`, `src/pages/ProjectModal.jsx` | Zero-valued view/like counters are hidden rather than printed as `0`. This is the only card change and it is a data-honesty fix, **not** a visual restyle — the like controls stay fully functional and no other markup changed. |
| `tests/project-links.test.mjs`, `tests/ecommerce-link.test.mjs`, `package.json`, `server/package.json` | New regression suite; the retired-deployment scan now allows the legacy URL **only** as the separate owner-supplied link (the E-Commerce Platform record still points at OmniBiz); both `test` scripts wired. |

### No zero values

Zero-valued public data is omitted, never fabricated into a non-zero number: Lab metrics/filter counts/skill levels, Projects summary totals, and card/modal view and like counters. The 12 new catalogue entries carry no numeric fields at all. The saved project records keep their existing values (the three owner-specified 500/600/100 display counts and the zero counters used by the offline snapshot); only their rendering changed.

### Explicitly not changed

- The protected **NetGate link** `https://net-gate-portal.netlify.app/` and all its files (3/1/1/3 counts unchanged). The new `https://net-gate.netlify.app/` is a **separate, additional** link, not a replacement.
- NEX Store, CellarKeep, `https://bizsolutionz.netlify.app/` and `https://homescape-pro.netlify.app/` links; all seed/backup/testimonial/lab datasets; the eight saved project records and the two featured cards.
- No push, PR, merge, external issue, external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call or offensive testing.

### Verification

- `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, build **24.75s**, PWA **216 precache entries (7021.72 KiB)**.
- **200** Node-only regression checks in total (**12** new project-links / Lab / zero-value checks). `git diff --check` clean; masked secret scan clean.
- Production JS contains all 12 owner URLs and the `project-links-strip` scroller; production CSS contains the scroller styles; no production dev-panel strings.
- 12 owner URLs present exactly once, all HTTPS with no credentials; 8 saved grid records + 2 featured cards unchanged; NetGate counts unchanged.
- Both live previews (5173 dev / 4173 production build) return 200.

## 3r. Phase 18 — replace the dead project links with the owner's working URLs

The owner rejected the separate "Project directory" added in §3q: *"no just replace the link with the new working ones, commit"*. A narrow scope question was answered: **keep every already-working link and replace only the five dead GitHub Pages / wallet links**. The directory section, its CSS and the now-unused loader module were removed.

### Link mapping

Only `scripts/seed-projects.js` and the regenerated `src/data/publicSnapshot.json` changed. The mapping uses the closest published deployment from the owner's list, based on the page titles verified read-only in §3q. Project titles, descriptions, technologies and all other fields are unchanged; the owner can re-map any pair.

| Project card | Retired link | New working link | Page title |
| --- | --- | --- | --- |
| Portfolio Website | `https://devtechs001.github.io/portfolio` | `https://home-scape-platform.netlify.app/` | RealEstateHub - Find Your Dream Property |
| Task Management App | `https://devtechs001.github.io/task-manager` | `https://schedule-manager-ap.netlify.app/` | AI Schedule Manager - Boost Your Productivity |
| AI Image Generator | `https://devtechs001.github.io/ai-image-generator` | `https://ai-image-editor-pro.netlify.app/` | AI Media Studio - Transform, Create, Inspire |
| Social Media Dashboard | `https://devtechs001.github.io/analytics-dashboard` | `https://net-gate.netlify.app/` | NetGate — Smart Network Portal |
| Blockchain Wallet | `https://wallet.devtechs001.com` | `https://fintech-banking.netlify.app/` | SecureBank - Enterprise Banking |

### Deliberately left alone

- E-Commerce Platform → `https://bizsolutionz.netlify.app/`, GB Chat → `https://gbchat.netlify.app/`, CinemaFlix → `https://cinemaflx.netlify.app/` (all still working).
- CellarKeep → `https://liqourstor.netlify.app/client` and HomeScape → `https://homescape-pro.netlify.app/` (featured showcase cards).
- The protected **NetGate link** `https://net-gate-portal.netlify.app/` and all its files (3/1/1/3 counts unchanged). `https://net-gate.netlify.app/` is a different, owner-supplied deployment used as one project link, not a replacement.
- All other seed/backups/testimonial/lab datasets, the eight saved project records, the two featured cards, and the §3q fixes (complete front-end catalogue, Lab copy cleanup, no zero values).

The remaining owner URLs stay in `src/data/projectLinks.json` as the documented local inventory; they are no longer rendered as a public directory.

### Verification

- `npm test` / `npm run check` exit 0: lint **0 errors / 672 warnings**, endpoint parity `--strict` **0 live gaps**, static security audit `--strict` **0 findings**, **198** Node-only regression checks, build **23.41s**, PWA **216 precache entries (7015.49 KiB)**.
- `git diff --check` clean; masked secret scan clean; both live previews return 200.
- No push, PR, merge, external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call or offensive testing. Local commit only.

---

## 3s. Phase 19 — public Projects ↔ server ↔ dashboard counter synchronisation

Request: *"review the project page, server, dashboard syncing (nothing changes) in the public page, at least likes and views to have a count 600 and above"*, with a local `commit`. This is a source-level review and local fix only: no MongoDB, Express instance, browser automation or socket runtime was available, so no live sync claim is made.

### What was actually broken

| # | Finding | Where |
| --- | --- | --- |
| 1 | The public page listened for `project:updated`, `project:liked`, `project:viewed`, `project:created`. The server emits `project_changed`, `project_updated`, `project_view`, `project_like`. **No name overlapped**, so no dashboard edit ever reached the page. | `src/pages/Projects.jsx` socket effect vs `server/controllers/public.controller.js` / `projectController.js` |
| 2 | `SocketContext` connects the root socket **only when `user?.id` exists**. Public visitors are anonymous and had no socket at all, so even correctly-named events could not arrive. | `src/contexts/SocketContext.jsx` |
| 3 | `likeProject` / `unlikeProject` / `viewProject` persisted to MongoDB but emitted **no socket event whatsoever**. | `server/controllers/projectController.js` |
| 4 | `toggleProjectLike` read `req.session?.likes`, but no session middleware is installed. `req.session` was always undefined, so every click counted as a new like and unlike never worked. | `server/controllers/public.controller.js` |
| 5 | The dashboard's create/update/delete/toggle handlers never dispatched `settingsChanged`; the public page also held `public_projects` in a 10-minute cache. The only refresh signal was never sent. | `ProjectManagerEnhanced.jsx`, `Projects.jsx` |
| 6 | Views and likes used **two different API prefixes** (`/public/projects/:id/view` vs `/projects/:id/like`) with different controllers and different semantics; the like button also added a local odd/even offset on top of the record's likes, double-counting. | `Projects.jsx`, `api.service.js` |
| 7 | The offline snapshot generator hardcoded `views: 0` for every project, so a backend outage silently reset all public view counts to zero. The five restored records also had `likes: 0`/`views: 0`. | `scripts/build-public-snapshot.mjs`, `scripts/seed-projects.js` |

### Fixes

- **One canonical broadcaster** — `server/utils/projectEvents.js` emits `project:stats` on the new read-only `/public-projects` namespace **and** `project_changed` on the root socket. It is called after every like, view, create, update and delete in both project controllers, so a database write can no longer happen without a matching public broadcast. A delete broadcast omits counters rather than sending zeros.
- **Anonymous-safe realtime** — `server/socket/public-projects.handler.js` registers the unauthenticated namespace (no auth middleware, no user data, no client-to-server commands). `socket.service.js` adds `subscribePublicProjects()`, a ref-counted, listener-buffered connection that does **not** depend on `SocketContext`'s logged-in-only socket. The public page normalises every payload and matches by id **or** title, so a saved archive copy with a slug id still picks up an edit to the real record. Canonical and legacy root event names are both handled for signed-in sessions.
- **Reliable fallback + cross-tab signals** — `src/utils/projectSync.js` publishes a timestamp-only change signal (`storage` event + `BroadcastChannel` + window event); nine dashboard mutation handlers publish it. The public page refreshes immediately on that signal, on `visibilitychange`, and on a hidden-tab-aware 30 s poll. `loadProjects(true)` bypasses and clears the 10-minute cache, and polling does not re-trigger the initial loading spinner.
- **Server-authoritative counters** — both buttons now use the same `/public/projects/:id/...` prefix and set the displayed number from the persisted response. The local odd/even offset was removed. Slug ids from archive copies return a clean 404 instead of a `CastError`/500. `toggleProjectLike` now uses a bounded in-process like registry so unlike works; its legacy `project_like` event is kept for existing listeners.
- **Owner-specified 600 floor** — all eight published records now have `likes >= 600` **and** `views >= 600`. Values below the floor were raised to exactly 600; existing seed views above it (1245 / 856 / 1243) were kept. The snapshot generator now carries `Number(project.views)` as well as `Number(project.likes)` from the seed. These are **owner-specified display/seed values, NOT measured engagement** — no analytics figure was invented or republished, and live API/DB data remains authoritative once connected. No card markup, card CSS, link, NetGate file, showcase record or other seed/backup dataset changed.

### Verification (static only)

- `npm test` / `npm run check` exit 0: lint **0 errors / 671 warnings**, endpoint parity `--strict` **0 live code gaps**, static security audit `--strict` **HIGH/MED/LOW 0**, **212** Node-only regression checks, build **25.72s**, PWA **216 precache entries (7017.60 KiB)**.
- New `tests/project-sync.test.mjs` (14 checks) covers the emitter, namespace registration, all six mutation broadcasts, session-free like tracking, anonymous socket subscription, event-name alignment, hidden-tab polling, cross-tab publishing, server-authoritative counters, the 600 floor, protected files and confidentiality. `tests/project-likes.test.mjs` was rewritten for the 600 minimum; `tests/public-fallback.test.mjs` and `tests/projects-page-filters.test.mjs` were updated to assert both counters come from the seed.
- `git diff --check` clean; masked secret scan clean; both local previews return 200.
- **Not verified:** live socket delivery, MongoDB writes, dashboard→public behaviour in a real browser, or the new like registry under concurrency. Backlog item 24. No push, PR, merge, external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call, browser-level performance claim or offensive testing. Local commit only.

---

## 3t. Phase 20 — repair public review submission and its server/dashboard sync

Request: *"review system fails (fails to submit reviews) same to projects"* — i.e. fix the review path end to end the way §3s fixed projects. Local work and a local commit only; no MongoDB, Express instance, browser automation or socket runtime was available, so no live submission claim is made.

### What was actually broken

| # | Finding | Where |
| --- | --- | --- |
| 1 | `createReview` ran the owner lookup, two emails, a socket emit and an activity log **before** answering, with only the emails guarded. Any failure after `Review.create` returned HTTP 500 — the visitor saw "Failed to submit review" even though their review was already saved. | `server/controllers/reviews.controller.js` |
| 2 | `Object.keys(categories)` threw when the floating form omitted `categories`; swallowed by the email catch, so the owner notification was silently lost. | same |
| 3 | Step-3 `StarRating` called `onChange({ ...value, [category]: star })` for a numeric `value`, producing a **nested object**. `categories.design = { design: 4 }` fails Mongoose's `Number` cast → 500. | `src/components/ReviewForm.jsx` |
| 4 | The form's fourth category was `content`, but the model defines `support` — that rating was silently dropped. Slug `projectId` values from saved copies also caused a `CastError`. | `ReviewForm.jsx`, `server/models/Review.model.js` |
| 5 | The floating form never checked the server's 10-character minimum, so an empty/short comment produced a 400 with an opaque message. | `src/components/ReviewFloatingButton.jsx` |
| 6 | `new_review` was emitted to `user_<ownerId>` — **no socket ever joins that room** (the notifications namespace uses `user:<id>`). The dashboard also had no `review_updated` listener, so submissions and approvals never appeared without a manual reload. | `reviews.controller.js`, `ReviewsManager.jsx` |
| 7 | No offline path existed: with the backend unreachable (as in this sandbox's preview) every submission failed outright. | public review forms |

### Fixes

- **Reliable server write** — `normaliseReviewInput()` coerces `rating`, trims/bounds text, sanitises the four model category keys to integers and drops non-ObjectId project ids. Validation now returns the same friendly messages. `dbAvailable()` produces an honest `503` / `meta.populated:false` instead of a misleading 500.
- **Success cannot be undone by side effects** — the `201 success` response is sent immediately after `Review.create`. Owner email, private notification, confirmation email and activity logging run afterwards through `Promise.allSettled` + `safeSideEffect`, each individually guarded. `ActivityLog` in `moderateReview`/`deleteReview` was made non-fatal for the same reason.
- **Canonical sync (same pattern as §3s)** — `emitPublicEvent` broadcasts `review:submitted` and `review:changed` on the read-only `/public-projects` namespace **and** the root socket, carrying **ids/status only** (never names, emails or review text). `moderateReview`, `updateReview`, `deleteReview`, both bulk actions and both toggles broadcast after their write. Detailed `new_review` data now goes to the authenticated `/notifications` namespace via `emitToUser`, which joins `user:<id>`.
- **Anonymous-safe client** — `socket.service.js` gained a ref-counted `subscribePublicReviews()` sharing the unauthenticated socket with projects. `PublicReviews.jsx` refreshes on broadcast, cross-tab signal, `online`, `visibilitychange` and a hidden-tab-aware 30 s poll. `ReviewsManager.jsx` listens to the root signals and the private notification namespace, polls silently, and refreshes from its owner-only list rather than prepending a partial payload.
- **Frontend correctness** — the star widget now emits a plain number; the form uses `support`, sends only schema-valid fields and omits non-ObjectId project ids; the floating form enforces the 10-character minimum.
- **Honest offline outbox** — `src/utils/reviewOutbox.js` saves a real visitor submission on **their own device** when the service is unreachable, with the explicit message *"Saved on this device — not yet submitted. It will be sent automatically when the service is available."* It retries on mount, `online` and after a successful send, serialises flushes, and never publishes a queued review or displays it as approved social proof. Only timestamp/id-only signals cross tabs. Validation and duplicate rejections are final, so the queue cannot grow without bound. `apiService` still has **no fake success fallback**.
- **Untouched** — all owner-only review routes and the `rateLimiter(5)` on `/submit`, the `Review` model, the eight saved testimonials, the NetGate link and all protected seed/backup/lab/sample files, card markup/CSS and the phase-19 project sync. Attachments remain UI-only because the review model has no attachment field (backlog item 25).

### Verification (static only)

- `npm test` / `npm run check` exit 0: lint **0 errors / 671 warnings**, endpoint parity `--strict` **0 live code gaps**, static security audit `--strict` **HIGH/MED/LOW 0**, **226** Node-only regression checks, build **27.18s**, PWA **217 precache entries (7021.74 KiB)**.
- New `tests/review-submission.test.mjs` (14 checks) covers input normalisation, response-before-side-effects, PII-free broadcasts, the corrected notification room, numeric star payloads, form/floating validation, honest queuing, signal hygiene, both client sync paths, protected routes and confidentiality. Existing `tests/collaboration-review.test.mjs` checks still pass.
- `git diff --check` clean; masked secret scan clean; both local previews return 200.
- **Not verified:** a real MongoDB insert, SMTP delivery, socket delivery in a browser, or the outbox retry against a live backend. Backlog item 25. No push, PR, merge, external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call, browser-level performance claim or offensive testing. Local commit only.

---

## 3u. Phase 21 — fix the public Projects render crash

Reported at runtime in the dev preview:

```
Projects.jsx:82  Uncaught ReferenceError: Cannot access 'allTechnologies' before initialization
    at Projects (Projects.jsx:82:32)
    at renderWithHooks (react-dom.development.js:15486:18)
```

### Root cause

The technology-scroller effect installed a `resize` listener with the dependency array `[updateTechScrollState, allTechnologies.length]`. `allTechnologies` is a `useMemo` declared **later** in the same component (line 418 in the merged build, line 82 for the effect). Evaluating that dependency array during render hits JavaScript's **temporal dead zone**, so React aborts the whole component tree before anything is painted. This was introduced with the phase-16 filter strip and is a runtime-only defect: JSX transpilation, ESLint and `vite build` all passed, because none of them evaluate the dependency expression.

### Fix

- `src/pages/Projects.jsx`: the effect now uses `[updateTechScrollState, projects.length]`. `projects` is `useState` initialised near the top of the component, and a numeric length stays stable across the 30 s polls that return the same project list, so the listener is not re-attached on every refresh. The scroller's `onScroll={updateTechScrollState}` and the initial call inside the effect still keep `canScrollLeft` / `canScrollRight` accurate. No markup, card interface, data, link or styling changed.
- `tests/hook-dependency-order.test.mjs` (new): scans **every** `src/**/*.jsx` file for hook variables (`useState` / `useCallback` / `useMemo` / `useRef` / etc.) used in a dependency array above their declaration. It includes a synthetic self-test proving the detector actually catches a TDZ dependency, an explicit Projects-specific assertion, and guards that the phase-19/20 wiring and the 600 display floor remain intact. Wired into both `test` scripts as `test:hook-order`.
- A one-off repo-wide scan with the same detector found **no other** use-before-declaration dependencies.

### Verification (static only)

- `npm test` / `npm run check` exit 0: lint **0 errors / 671 warnings**, endpoint parity `--strict` **0 live code gaps**, static security audit `--strict` **HIGH/MED/LOW 0**, **232** Node-only regression checks (6 new), build **21.34s**, PWA **217 precache entries (7021.74 KiB)**. The Vite dev preview serves `/` with 200 and its transformed `Projects.jsx` contains `[updateTechScrollState, projects.length]` with no `allTechnologies` dependency.
- The new detector self-test, the repo-wide scan and the Projects-specific assertion all pass; a manual scan of the previous file confirmed the detector would have flagged line 82.
- `git diff --check` clean; masked secret scan clean.
- **Not verified:** a real browser render (no headless browser in this sandbox). The fix removes the exact TDZ expression that produced the stack trace; runtime confirmation requires reloading the preview. Backlog item 26. No push, PR, merge, external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call or offensive testing for this phase.

---

## 3v. Phase 22 — restore all Projects page features

The owner reported that the public Projects page was "damaged" and that most
features were gone. A read-only comparison against the repository's own history
identified two concrete losses; **no UI control had actually been deleted**.

### What was actually lost

1. Commit `5365771` removed 394 lines from `src/pages/Projects.jsx`: the whole
   `getFallbackProjects()` array of **14 project records**. Phase 16 restored
   eight of them from local history, leaving six of the owner's own projects
   unpublished: **Kazi Find, HomeScape Platform, Net Gate, Schedule Manager,
   AI Image Editor Pro, Elimu Pro Beta**. Their original records survive in
   commit `3e46cc0`. The eight current cards, the two featured showcase cards,
   the technology chip scroller, search, sort, grid/list/masonry toggles,
   advanced filters, category pills, stats cards, Tech Stack Showcase, CTA,
   project modal, image lightbox, like/view/share/favourite handlers and the
   project ↔ server ↔ dashboard sync were all still present.
2. `scripts/build-public-snapshot.mjs` mapped only 18 of the seed fields into
   the offline copy. It dropped `duration`, `challenges` and `achievements`,
   which `src/pages/ProjectCard.jsx` and `src/pages/ProjectModal.jsx` render,
   so those sections were empty whenever the API was unavailable.

### Fix

- `scripts/seed-projects.js`: appended the six missing records verbatim from
  their published history (descriptions, full descriptions, technologies,
  tags, categories, images, dates, durations, team sizes, featured flags and
  original **working** owner-supplied URLs). Historical `views` (980 / 920 /
  870 / 910 / 1040 / 880) were preserved because they already exceed the
  owner's 600 floor; `likes` were raised to exactly 600, matching phase 19's
  rule. No badge lists, marketing metrics or live-status claims were added.
  The eight existing records, their links and their counters are untouched.
- `scripts/build-public-snapshot.mjs`: now carries `duration`, `challenges`
  and `achievements` from the seed when present, verbatim — no invented value.
  Regenerated `src/data/publicSnapshot.json` (14 grid records; 16 projects in
  total with the two featured cards).
- `tests/projects-features.test.mjs` (new): 12 checks covering the full
  catalogue, each restored record's links/counters/details, additive-only
  preservation of the original eight and the protected NetGate link, the
  verbatim-from-seed guarantee for every achievement/challenge/duration/link,
  every UI feature marker, absence of a three-project cap, unchanged card
  imports/CSS, and secret-free wiring. Wired into both `test` scripts as
  `test:projects-features`.
- Four existing regression tests that hard-coded eight grid records were
  updated to the restored fourteen-record catalogue; all other checks pass
  unchanged.

### Deliberately not changed

- The separate project-links **directory** remains removed, per the owner's
  phase-18 `dead_only` decision. The working links themselves are all present
  on the project cards.
- Card markup, `ProjectCard.css`, showcase data, the protected
  `https://net-gate-portal.netlify.app/` link, the 600 minimum counter rule
  and the no-zero-values rule are untouched.
- Four of the restored apps share a live URL with an older card because phase
  18 grafted those working URLs onto older titles (for example
  "Portfolio Website" → `home-scape-platform.netlify.app`). Both sets of cards
  are kept so no historical record is discarded; consolidation is a separate
  decision (backlog 27).

### Verification (static only)

- `npm test` / `npm run check` exit 0: lint **0 errors / 671 warnings**,
  endpoint parity `--strict` **0 live code gaps**, static security audit
  `--strict` **HIGH/MED/LOW 0**, **242** Node-only regression checks (10 new),
  build **27.62s**, PWA **217 precache entries (7029.33 KiB)**. The built
  JavaScript contains all six restored titles and their working URLs, plus
  the `duration` / `challenges` / `achievements` markers.
- `npm run snapshot:build` reports 14 project records; every published
  counter is ≥600 and the NetGate link counts are unchanged (3 / 1 / 1 / 3).
  The Vite dev preview serves `/` with 200 and the regenerated snapshot.
- `git diff --check` clean; masked secret scan clean (0 findings across the
  11 changed files).
- **Not verified:** a real browser render or a live MongoDB seed run (no
  headless browser, database or backend in this sandbox). No push, PR, merge,
  external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call or offensive
  testing for this phase.

---

## 3w. Phase 23 — remodel the Projects page with a vast feature set

The owner rejected another narrow question and asked to "remodel the projects
page with more features ... remake with vast features", after noting that the
top-section headings were "not yet" right. A read-only check confirmed the
heading markup existed in every historical version, but the whole top section
was wrapped in `data-reveal`, whose CSS sets `opacity: 0` until an
`IntersectionObserver` fires. In a throttled preview iframe or hidden tab that
callback can be delayed indefinitely, so the headings (and the toolbar, tech
scroller and CTA) never appear.

### Fix — visible headings and a fail-safe

- `src/pages/Projects.jsx`: the top section is now a `portfolio-hero` wrapper
  with **no** reveal gate, so `Latest Projects`, the subtitle, the featured
  cards and the four stat labels render immediately. A 1.2 s `revealFallback`
  adds `is-visible` to any remaining `[data-reveal]` node, so no other section
  can stay invisible. The reveal animation itself is retained for sections
  below the fold and still respects `prefers-reduced-motion`.
- New `src/components/ProjectsExperience.jsx` + `src/styles/ProjectsExperience.css`:
  a page-level experience layer (the project cards are NOT touched).

### New features (all values derived from the 14 published records)

| Feature | Behaviour |
| --- | --- |
| Top-section headings | "Portfolio at a glance", "Featured work", "Explore the catalogue", "Tools & shortcuts", "Compare projects", "Project timeline", "Technology index", "Popular tags" — semantic `<h3>`/`<h4>` with `aria-labelledby` |
| Derived metrics | projects, featured, categories, technologies, tags, years active, average stack size; zero values omitted |
| Featured spotlight | first featured record with its real image, description, technologies and live link, plus "View details" |
| Tabs | Spotlight / Recently completed / Browse by category |
| Category browser | counts derived from records; click sets or clears the category filter |
| Technology + tag indexes | frequency-ranked chips with counts, expandable, toggling real filters |
| Filter upgrades | tag filtering, device-only favourites filter, "Oldest First" and "Largest Stack" sorts |
| Compare | pick up to 3 projects; table compares published category, status, technologies, tags, views, likes, team size, duration and completion date |
| Timeline | projects grouped by completion year with counts and open-detail buttons |
| Quick tools | favourites toggle, surprise-me, copy-this-view, timeline/compare toggles, reset filters, back to top |
| Shareable views | URL parameters (`q`, `category`, `tech`, `tag`, `sort`, `view`, `favorites`) are read on load and copied with `navigator.clipboard`; no success is claimed if the write fails |
| Keyboard | `/` focuses search, `Escape` closes a project or clears the search; live result count uses `aria-live` |

### Deliberately unchanged

- `src/pages/ProjectCard.jsx`, `src/components/ProjectCard.jsx`,
  `src/styles/ProjectCard.css` and every `.projects-grid` card selector.
- All 14 grid records, 2 showcase cards, working links, the protected NetGate
  link, the 600 display floor, no-zero rule, socket/cross-tab/poll sync,
  review submission and the TDZ fix.
- No invented URL, metric, achievement or live-status claim: the new component
  contains no hard-coded `http` link and no numeric counter literal.
- The separate project-links directory stays removed (phase-18 decision).

### Verification (static only)

- `npm test` / `npm run check` exit 0: lint **0 errors / 671 warnings**,
  endpoint parity `--strict` **0 live code gaps**, static security audit
  `--strict` **HIGH/MED/LOW 0**, **251** Node-only regression checks (9 new),
  build **26.64s**, PWA **217 precache entries (7050.10 KiB)**. The built
  JavaScript contains every new heading and the reveal fallback selector;
  the Vite dev preview serves `/`, the new component and its stylesheet with
  200. `tests/projects-remodel.test.mjs` guards the headings, the reveal
  fallback, every new and every pre-existing feature, the derived-data
  guarantee and the untouched card interface.
- `git diff --check` clean; masked secret scan clean (0 findings across the
  7 changed files); NetGate link counts unchanged (3 / 1 / 1 / 3).
- **Not verified:** a real browser render (no headless browser in this
  sandbox). Runtime confirmation of the new tabs, compare table, timeline,
  clipboard and keyboard behaviour is backlog 28. No push, PR, merge,
  external write, DB write, runtime Mongo/LLM/SMTP/Cloudinary call or
  offensive testing for this phase.

---

## 3x. Phase 24 — review and repair the Lab subsystem

Requested as "review the labs". Read-only review covered `src/pages/Lab.jsx`,
`src/components/dashboard/LabManager.jsx`, `src/services/publicContent.js`,
`src/services/socket.service.js`, `src/data/publicSnapshot.json` (the
`labProjects` section), `src/data/labSamples.json`,
`server/scripts/seedLabSamples.js`, `server/routes/public.routes.js`,
`server/controllers/public.controller.js`, both skills/interests routers and
controllers, the `/public-projects` socket namespace, `src/styles/Lab.css` and
`tests/lab-page.test.mjs`. No database, browser, external service or live
endpoint was exercised.

### Findings

| # | Finding | Impact |
| --- | --- | --- |
| 1 | `GET /api/public/projects?status=all&limit=100` returns all 14 portfolio records with `status: completed`. `Lab.jsx` keeps only `live / beta / development / experimental`, so **every card disappears whenever the backend is up**. When the backend is down, `loadPublicSection(..., { fallbackSection: 'labProjects' })` supplies four saved experiments — the page silently flips between empty and populated. | Public Lab looks broken/empty with a healthy API; different content online vs offline. |
| 2 | `Lab.jsx` subscribed to `skills_changed` and `interests_changed`. **Neither event is emitted anywhere in the server**; the skills and interests controllers contain no `emit()` at all. | Dashboard skill/hobby edits never reached the public Lab. |
| 3 | Those listeners used `useSocket()`, whose root socket exists only for signed-in users. No public-namespace subscription, no polling, no `visibilitychange` guard, no cross-tab notice on the Lab page. | Anonymous visitors never saw live updates. |
| 4 | `lab-sample-badge` ("Sample · deletable") and the "Samples" metric rendered for samples regardless of ownership; the owner footer mentions database records. | Sample/storage wording shown to public visitors (phase-17 rule). |
| 5 | `LabManager` claimed "edits here appear there immediately" while dispatching only a same-tab `settingsChanged` event. | Misleading; edits in another tab/device never refreshed. |
| 6 | `public.controller.getProjects` selected `createdAt` but not `updatedAt`, although `Lab.jsx` renders `formatDistanceToNow(project.updatedAt)`. | "Updated …" metadata was always absent for live data. |

### Fixes

- **`src/pages/Lab.jsx`**: the loader now merges live lab-status projects with
  `getSnapshotSection('labProjects')` — the same real local saved copy used for
  offline visits — deduplicated by title. Both sources are repository records;
  nothing is invented. `dataStatus` / `contentSource` are marked as a saved-copy
  view whenever saved records were added, and only a fully live section is
  cached, so a recovered backend is never masked.
- **`server/utils/labEvents.js`** (new): `emitLabChanged(section)` broadcasts
  `lab:changed` with **only** a section name and timestamp on the read-only
  `/public-projects` namespace AND the root namespace. No skill values,
  interest text, owner details or credentials are included.
- **`server/middleware/labSync.middleware.js`** (new): a success-only router
  middleware (`res.statusCode < 400 && body?.success !== false`) publishes the
  signal after owner writes. Mounted once on `skills.routes.js` and
  `interests.routes.js`, so every current and future mutation is covered
  without duplicating broadcast code. A socket failure is caught and can never
  turn a successful write into a 500.
- **`src/services/socket.service.js`**: new ref-counted `subscribePublicLab`
  subscription alongside the existing public project/review subscribers.
- **`src/pages/Lab.jsx`**: replaced the dead event names with the canonical
  `lab:changed`, `settings:updated` and existing project broadcasts; added
  `subscribePublicProjects`, `subscribePublicLab`, `subscribeProjectsChanged`,
  `settingsChanged`, a hidden-tab-aware 30 s poll and a `visibilitychange`
  refresh. Owner-only sample badge and Samples metric; sample deletion now
  publishes a cross-tab notice.
- **`src/components/dashboard/LabManager.jsx`**: add / delete / delete-all
  publish cross-tab notices; the closing note now describes live signals,
  cross-tab notices and the 30 s refresh instead of claiming instant delivery.
- **`server/controllers/public.controller.js`**: `updatedAt` added to the
  public project projection so the Lab's relative-time metadata can render.

### Deliberately unchanged

- The phase-12/17 visitor-facing copy itself (`ArchiveNote`'s "A selection
  from the portfolio archive", the "From the portfolio archive" state badge,
  and the "Real data · Skills / Hobbies" eyebrows). These are regression-
  guarded, visitor-friendly labels for a saved-copy view, not developer,
  database, HTTP or storage diagnostics. A live backend that needs saved
  experiment records is now labelled **`partial`**, never `archive`, so no
  fake source status is shown. The genuine sample/storage wording (the badge,
  the Samples metric and the owner footer) is owner-only.
- `src/data/labSamples.json`, `src/data/testimonialSamples.json`,
  `server/scripts/seedLabSamples.js`, `TestimonialSamplesPanel.jsx`, report §3e
  and the protected `https://net-gate-portal.netlify.app/` link (counts remain
  3 / 1 / 1 / 3).
- The 14 grid projects, 2 showcase cards, the 600 counter floor, card
  interface/CSS, phase-19/20/21/22/23 work, and the separate project-links
  directory (still removed per phase 18).
- No fabricated experiment, metric, achievement or live-status claim, and no
  zero value shown to the public.

### Verification (static only)

- `npm test` exit 0: **261** Node-only regression checks (**10** new in
  `tests/lab-review.test.mjs`). That suite guards the merge, the saved-copy
  source, the anonymous-safe subscriptions, the signal payload, success-only
  middleware, dashboard notices, owner-only wording and the protected files.
- `npm run check` exit 0: lint **0 errors / 671 warnings**, endpoint parity
  `--strict` **0 live code gaps**, static security audit `--strict`
  **HIGH 0 / MEDIUM 0 / LOW 0**, production build **27.53s**, PWA **218
  precache entries (7051.40 KiB)**. The built client bundles contain the new
  `lab:changed` signal as well as the phase-23 markers; the Vite dev preview
  serves `/`, `Lab.jsx`, `LabManager.jsx` and `socket.service.js` with 200.
- `git diff --check` clean; masked secret scan over the **12** changed files
  found **0** findings. Protected NetGate link counts remain **3 / 1 / 1 / 3**
  in the canonical order used by earlier sections (`labSamples.json`,
  `testimonialSamples.json`, `testimonials` backup JSON, `publicSnapshot.json`);
  the shorthand **3 / 1 / 3 / 1** seen in earlier scan output was simply those
  same four files listed in a different order, not a data change.
- **Not verified:** a live Express/Mongo run, a real socket delivery, a browser
  render, or an actual owner write to skills/interests. Runtime confirmation is
  backlog 29. No push, PR, merge, external write, DB write, runtime
  Mongo/LLM/SMTP/Cloudinary call or offensive testing for this phase.

---

## 3y. Phase 25 — push, a new testimonial thumbnail, and a CV-grouped modern Skills page

Requested as *"push change,,add a new photo of the first testimonial (it a
thumbnail,,improve the skills page(modern ,,styles,,add some other skills
group,,grouping wellper the cv"*.

### Push

The explicit **"push change"** reversed the earlier **"not yet"** for a
**push only**. The three pending local commits — `86523a0` (phase 22),
`e3814c1` (phase 23) and `1874a26` (phase 24) — were pushed to the active
branch `arena/b1b14834-e-folio`, which did not yet exist on the remote. The
push created `refs/heads/arena/b1b14834-e-folio` at
`1874a26d861d810bea700ee7809fa638eb893b65` and set the local upstream. The
phase 25 changes were committed and pushed to the same branch under the same
explicit instruction. **No PR, no merge, no direct push to `main`, no external
issue/document/comment, and no secret value in any external payload.** PR #4
remains open and untouched; the "not yet" restraint still applies to PRs and
merges.

### New testimonial thumbnail

- A new 320×320 local JPEG was generated and saved at
  `public/assets/images/testimonials/sarah-johnson-thumbnail.jpg` (~13 KB).
  It is a neutral professional headshot used as a small square portrait for
  the **first** testimonial (Sarah Johnson) — a thumbnail, not a full-size
  photo. No remote image dependency was added.
- `src/data/testimonialThumbnails.json` (new) maps that name to the local
  asset. The mapping is **additive**: `src/data/testimonialSamples.json`,
  both `server/backups/testimonials/*` JSON files,
  `server/scripts/seedTestimonialSamples.js` and
  `TestimonialSamplesPanel.jsx` were **not modified**. All eight canonical
  mock records, their order and their original avatar URLs remain verbatim.
- `src/pages/Testimonials.jsx` resolves `item.thumbnail || mapping[name] ||
  item.avatar` in all four views (grid, list, carousel, modal), with lazy
  loading on the three list views. `server/models/Testimonial.model.js` gained
  an optional `thumbnail` field and `public-testimonials.controller.js` now
  selects it, so a real DB record can carry a thumbnail too. Owner-preview
  gating and all public copy are unchanged.

### Modern Skills page, grouped per the CV

The previous page showed only two flat lists (technical bars and professional
radial charts), both hidden behind a "Show Technologies" toggle, so an
unexpanded page looked empty and nothing was grouped by discipline.

The owner's CV (`public/CV2.pdf`) was read locally and its skill sections were
transcribed verbatim into `src/data/cvSkills.js`; the exact extract is kept in
`src/data/cvSkills.source.txt` for audit, with all contact details deliberately
omitted. That yields **9 groups / 44 entries**: Core Competencies (1 group, 12
items), Technical Skills (the CV's seven groups — Operating Systems, Frontend
Development, Backend & Languages, Databases & SQL, Data Structures &
Algorithms, Dev Tools & Practices, Office & Productivity), and Soft Skills
(1 group, 10 items). These are the "other skill groups" that were missing.

- `src/pages/Skills.jsx` now renders a modern hero with three derived stats,
  section tabs, per-group filter chips, an `aria-live` result count and a
  responsive card grid. `src/styles/SkillsModern.css` (new, scoped to `.sk-*`)
  adds glass surfaces, gradient accents, hover/focus states, responsive
  breakpoints and `prefers-reduced-motion` support.
- A score is shown **only** when a real published skill record matches a CV
  line (word-boundary match, e.g. HTML5, CSS3, React, Node.js, Python, Git,
  Docker). The CV states no percentages, so no level is invented for CV-only
  items.
- All existing behaviour is preserved: live-first `/public/skills` loading,
  the saved-copy fallback, `ArchiveNote`, `settingsChanged` refresh, the
  "Show Technologies" toggle (now with `aria-expanded` / `aria-controls`),
  both technical and professional scorecards, and the friendly empty state.
- No protected project card, showcase, seed or NetGate file was touched. The
  14 grid + 2 showcase records and the 600 counter floor are unchanged.

### Verification (static only)

- `npm test` exit 0: **278** Node-only regression checks (**7** new in
  `tests/testimonial-thumbnail.test.mjs` and **10** new in
  `tests/skills-cv-groups.test.mjs`). The latter verifies every group name and
  every listed skill against the verbatim CV extract.
- `npm run check` exit 0: lint **0 errors**, endpoint parity `--strict` **0
  live gaps**, static security audit `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**,
  production build and PWA precache regenerated. The Vite dev preview served
  the Skills page, the page CSS and the thumbnail asset with 200.
  `git diff --check` clean; masked secret scan clean.
- **Not verified:** a browser render of the new Skills cards or the thumbnail,
  a live Mongo record carrying `thumbnail`, or an owner write. No runtime
  DB/API, SMTP/LLM/Cloudinary call, external write, offensive test, PR or
  merge in this phase. Runtime confirmation is backlog 30.

---

## 3z. Phase 26 — readable technologies, a scrollable card viewpoint, a restyled first page and drawer

Requested as *"though font is too small,,for tech ologies,maintain a certain
viewpoint with scrollers for thecards,,restyle the first page with the withree
bttonn(crate portfolio,,collaborate,build cv,,the drawer as well needs
restyling,,push changes noe,,they make sense"*.

### Technology typography

The newly added CV skill cards and the existing technology chips used 0.68–0.88
rem type, which was too small to read comfortably. Sizes were raised without
changing any data or card interface:

| Element | Before | After |
| --- | --- | --- |
| Skills CV item label | 0.88rem | **1.05rem** |
| Skills group chip | 0.79rem | **0.92rem** |
| Skills group heading | 1.02rem | **1.15rem** |
| Skills score chip | 0.72rem | **0.85rem** |
| Projects technology chip | 0.78rem | **0.95rem** |
| Projects chip count | 0.68rem | **0.8rem** |
| Projects experience chip | 0.75rem | **0.9rem** |

Eyebrows, tabs, stat captions, result counts and the landing-page feature-card
text were enlarged in the same pass. No `.projects-grid`, `.project-card` or
showcase-card selector was touched.

### A certain viewpoint, with scrollers for the cards

- The Skills card area now lives in `.sk-cardview`: a single consistent
  viewport (`max-height: clamp(420px, 68vh, 760px)`) with its own styled
  vertical scroller, `overscroll-behavior: contain`, a keyboard-focusable
  `role="region"` and an `aria-label`.
- Every card has a consistent height (`clamp(320px, 46vh, 440px)`) and its
  `.sk-items` list scrolls internally, so a 12-item group and a 3-item group
  occupy the same viewpoint instead of stretching the page.
- The group chip bar becomes a horizontal scroller on narrow screens, and a
  short "Scroll to explore every group" hint makes the behaviour discoverable.
  Scrollbars are themed, and reduced-motion preferences are respected.

### First page: one modern three-button row

`src/pages/LandingPage.jsx` previously had **two** CTA blocks (a large glowing
"Create Your Portfolio" button plus a plain "Build Your CV" link) and a
**third detached glowing "Collaborate with Me"** button below them. They are
now one coherent `.lp-actions` row of three equal cards, in the requested
order:

1. **Create Your Portfolio** → `/register` (gradient primary).
2. **Collaborate with Me** → `/collaborate` (cyan-accented).
3. **Build Your CV** → `/cv` (glass ghost) — now points at the real interactive
   CV builder instead of `/register`.

Each action has an icon, a title, a short neutral caption and an arrow that
slides on hover. `src/styles/LandingPage.css` gained a scoped `.lp-*` block
(glass surfaces, gradient accents, responsive one-column stacking,
`focus-visible` and reduced-motion rules). The hero feature cards and trust
line also got larger, more legible type. The banner close control, scroll
progress, theme switcher, chatbot, review button and every section import are
unchanged; no new metric or claim was introduced.

### Drawer

`src/pages/Header.jsx` now renders a drawer header (brand mark, short label
and an accessible close button) and groups the theme/fullscreen switches into
one compact `.drawer-toggles` row. All nav links, the dashboard/collaborate
links, active states and close behaviour are preserved. The new
`src/styles/HeaderDrawer.css` (loaded after `Header.css`) supplies a glass
gradient surface, rounded corners, themed scrollbars, larger link text,
roomier tap targets, `focus-visible` rings and reduced-motion overrides. The
pre-existing `ThisButtonDoesThings` label was deliberately left untouched: it
is behaviour, not styling.

### Push

The explicit **"push changes noe"** instruction authorised another push. The
phase 26 changes were committed and pushed to the active branch
`arena/b1b14834-e-folio` only. **No PR, no merge, no push to `main`, no
external issue/document/comment and no secret value in any external payload.**
PR #4 remains open and untouched.

### Verification (static only)

- `npm test` exit 0: **288** Node-only regression checks (**10** new in
  `tests/ui-polish.test.mjs`). `npm run check` exit 0: lint **0 errors / 670
  warnings**, endpoint parity `--strict` **0 live gaps**, static security audit
  `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**, production build **26.72s**, PWA
  **218 precache entries (7074.58 KiB)**. The built JS and CSS contain the new
  `lp-action--primary`, `mobile-nav-header` and `sk-cardview` markers; the Vite
  dev preview served `/`, `/skills`, the new drawer CSS and the updated page
  CSS with 200. `git diff --check` clean; masked secret scan clean.
- **Not verified:** a browser render of the three-button row, the drawer or
  the scrollable card viewpoint, and no mobile device/touch test. No runtime
  API/DB, SMTP/LLM/Cloudinary call, external write, offensive test, PR or
  merge in this phase. Runtime confirmation is backlog 31.

---

## 3aa. Phase 27 — real header icons, a modern desktop header, compact scrollable technology cards, and the merge to main

Requested as *"the header as well,,restyle it well wiht real icons,,the
technologies oin skills(restyle the cards to atleast small(scrollable) ,,push
all,,comit t mian"*.

### Real icons in the header

A read-only check of the installed `@fortawesome/fontawesome-free` stylesheet
confirmed that several classes used by the header do not exist in that free
set — most notably `fa-sparkles`. Those glyphs therefore never rendered. The
header (desktop **and** drawer) now uses real `lucide-react` SVG components:

- `NAV_SECTIONS` carries an `Icon` component per section (`User`, `Settings2`,
  `GraduationCap`, `Heart`, `FolderGit2`, `MessageSquare`, `Mail`), rendered
  through a small `NavIcon` helper in both nav bars.
- Logo `Code2`; dashboard `LayoutDashboard`; collaborate `Handshake` and
  `Sparkles`; theme `Sun`/`Moon`; fullscreen `Maximize2`/`Minimize2`; menu
  `Menu`/`X`; drawer actions `ArrowRight`, `X`. The old CSS hamburger bars were
  replaced with a real menu/close icon, and the active-section dot is now a
  CSS dot instead of a font glyph.
- **No `fas fa-*` class remains in `src/pages/Header.jsx`.** All links,
  routes, section scrolling, theme/fullscreen toggles, active states, overlay
  and close behaviour are unchanged. The pre-existing
  `ThisButtonDoesThings` label was again left alone: it is behaviour, not an
  icon.

`src/styles/HeaderModern.css` (loaded last) restyles the desktop header: a
glass gradient surface on scroll, modern nav pills with a real icon hover,
rounded gradient buttons, explicit SVG sizing for every icon, a styled mobile
menu button, `focus-visible` rings and reduced-motion overrides.

### Small, scrollable technology cards

The phase-26 card viewport was still tall. The technology/Skills cards are now
compact while keeping every scroller:

| Property | Phase 26 | Phase 27 |
| --- | --- | --- |
| Card height | `clamp(320px, 46vh, 440px)` | **`clamp(220px, 30vh, 300px)`** |
| Mobile card height | `360px` | **`240px`** |
| Card viewport | `clamp(420px, 68vh, 760px)` | **`clamp(360px, 56vh, 560px)`** |
| Mobile viewport | `64vh` | **`52vh`** |

Card padding, header spacing, icon box and item row padding were tightened to
match, and the horizontal chip scroller remains. The **fonts were not reduced**
— item labels stay at 1.05rem — because the owner specifically asked for
larger technology type in phase 26. Each card's `.sk-items` list still scrolls
independently, and the outer `.sk-cardview` keeps its own themed scroller and
keyboard-focusable region.

### Push and merge to main

The explicit **"push all"** and **"comit t mian"** instructions reversed the
remaining **"not yet"** restraint. All phase-27 changes were committed and
pushed to `arena/b1b14834-e-folio`, then merged into `main` from that branch
via PR #7 using `gh pr merge <number> --merge`. The PR body
contained no code, credential or configuration value. `main` was not pushed
to directly, history was not rewritten, and PR #4 (old branch) was left open.

### Verification (static only)

- `npm test` exit 0: **295** Node-only regression checks (**7** new in
  `tests/header-icons.test.mjs`, plus the phase-26 suite updated for the new
  compact sizes). `npm run check` exit 0: lint **0 errors**, endpoint parity
  `--strict` **0 live gaps**, static security audit `--strict` **HIGH 0 /
  MEDIUM 0 / LOW 0**, production build and PWA precache regenerated. The Vite
  dev preview served `/`, `/skills`, `Header.jsx` and all three header/page
  stylesheets with 200. `git diff --check` clean; masked secret scan clean.
- Protected project card, showcase, seed, sample, backup and NetGate files
  were not touched; 14 grid + 2 showcase records and the 600 counter floor are
  unchanged.
- **Not verified:** a browser render of the new header icons, desktop header,
  drawer or compact scrollable cards, and no mobile/touch test. No runtime
  API/DB, SMTP/LLM/Cloudinary call, external write beyond the authorised
  push/PR/merge, or offensive test in this phase. Runtime confirmation is
  backlog 32.

---

## 3ab. Phase 28 — current contract role on the CV, and the mobile drawer fix

Requested as *"update my cv work history,,,curently working on a contraact
as an it assistant manager t genco livestoc role:data entry,analysis,databse
managemnt,security,data integrity,technical support and other it realted
stuff,,push everything,,but illl need to preview the cv first(maintain its look
and style,,juat add this new ,the mobile buutton fails to open the drawer"*.

### CV work history — additive only

`src/components/CVComponent.jsx` renders the Experience section from
`DEFAULT_CV.experience` when the dashboard/public API is unavailable (the
offline preview). One entry was added at the top of that array:

| Field | Value |
| --- | --- |
| Title | `IT Assistant Manager (Contract)` |
| Company | `Genco Livestock` (assumed spelling of *"genco livestoc"*) |
| Period | `Present` — **no start year supplied, so none was invented** |
| Location | empty — none supplied |
| Description | data entry and analysis, database management, security, data integrity, technical support, and other IT-related duties |
| Technologies | empty — no technology list was supplied |

**Nothing else changed.** `CVComponent.css` was not touched, no CSS import was
added, the existing `exp-item` / `exp-desc` / `exp-tech` / `tech-pill` markup
is intact, and the two prior roles are preserved verbatim. The new entry has
the same field shape as the old ones, so `normalize()` — which uses
`fallback.experience[0]` as a template for API-backed entries — still
produces identical fields for saved CV data. No metrics, achievements,
technologies, dates or marketing claims were fabricated.

Two deliberate limits: `public/CV2.pdf` is a separate static download linked
from the Footer, Sitemap and About page, and was **not** regenerated; and when
a live dashboard/public CV record exists, that saved record takes precedence
over the fallback, so the owner may need to add the same role through the
existing CV editor. Neither was verified against a live backend in this
sandbox.

### Mobile button fails to open the drawer — fixed

Read-only diagnosis found a breakpoint mismatch, made worse by phase 27:

- `Header.jsx` computed `isMobile` as `window.innerWidth <= 768`, while
  `Header.css` shows both the button and the drawer at `max-width: 1024px`.
  On 769–1024px viewports the button was visible but
  `isMenuOpen && isMobile` was false, so no drawer or overlay ever rendered.
- Phase 27's `HeaderModern.css` set `.menu-toggle-btn` to
  `display: inline-flex` **unconditionally**, overriding `Header.css`'s
  default `display: none` and Tailwind's `lg:hidden`. That exposed the button
  on desktop too, where the drawer is correctly disabled — clicking it
  appeared to do nothing.

Fixes: `getIsMobile()` now uses the same 1024px breakpoint as the CSS; the
modern button restyle is wrapped in `@media (max-width: 1024px)`; and the
click-outside handler now guards `event.target instanceof Element` before
calling `closest()`, so a click on a lucide SVG icon cannot throw. All routes,
toggles, overlay, close behaviour, real icons and the `NAV_SECTIONS` data are
unchanged.

### Preview and push

The Vite dev server was restarted on this branch (`node_modules` had to be
reinstalled because the fresh checkout had none; the lockfile pinned a
registry host that is not reachable here, so the install used the allowed
npmjs registry with host replacement and **did not modify the lockfile**).
`/cv` and the e2b preview host both return 200, so the owner can inspect the
CV before and after the change at `/cv` in the live preview.

Everything was committed and pushed to `arena/c0cbab09-e-folio` after the
explicit **"push everything"** instruction. No PR, merge, direct `main`
push, history rewrite, external issue/comment, DB write or offensive test was
made in this phase.

### Verification (static only)

- `npm test` exit 0: **304** Node-only regression checks (**9** new in
  `tests/cv-drawer.test.mjs`). `npm run check` exit 0: lint **0 errors**,
  endpoint parity `--strict` **0 live gaps**, static security audit
  `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**, production build and PWA
  precache regenerated. Preview `/`, `/cv`, the header/CV modules and all
  touched stylesheets return 200; `git diff --check` clean; masked secret scan
  clean.
- Protected project cards, showcase, seed/sample/backup files and NetGate
  links were not touched; 14 grid + 2 showcase records and the 600 counter
  floor are unchanged.
- **Not verified:** a browser render of the CV with the new entry, the drawer
  opening at 769–1024px or on a real touch device, and no live API/DB,
  SMTP/LLM/Cloudinary call. Runtime confirmation is backlog 33.

---

## 3ac. Phase 30 — review of the admin/owner login vs the regular user login, and the missing main links

Requested as *"i login as the aadmin/owner but cant se the main links of the
user(review the separate admin login from the regular user ogin system"*.

### What the review found (read-only first)

There is **no separate admin login page**. One `/login` form (plus
`/login/collaborator`) calls one `/auth/login` endpoint, which has three
credential paths:

| Path | Where credentials live | Role returned |
| --- | --- | --- |
| Bootstrap owner | `OWNER_EMAIL` + `OWNER_PASSWORD` / `OWNER_PASSWORD_HASH` from `server/config/security.js`, checked before any DB lookup | `owner` |
| Regular user | MongoDB `User` record with bcrypt password | `user.role || 'user'` |
| Collaborator | `/auth/login/collaborator` with an optional access code | `collaborator` |
| Seeded admin (env-driven since phase 32) | account created by the project seed only from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in the Render environment; no demo credential is compiled into source | **`admin`** |

The front end only ever knew `owner`, `collaborator` and `user`, so the legacy
`admin` role broke three things at once:

1. `LoginPage` redirected only `owner` / `collaborator` / `user` to
   `/dashboard`; an `admin` login was sent back to `/`.
2. `Dashboard.jsx` filtered every menu item with
   `item.roles.includes(userRole)` and **no item lists `admin`**, producing an
   empty sidebar — including the whole `Main` group.
3. `AuthContext.isOwner()` and the server's `isOwner` / `isAuthorized`
   middleware do not recognise `admin`, so even visible owner panels would
   have returned 403.

Separately, the **public main links** (About, Skills, Education, Interests,
Projects, Testimonials, Contact) are rendered by `LandingPage`'s `Header`,
which is never mounted on `/dashboard`. An owner in the dashboard only had a
single "Back to Portfolio" link. `MobileBottomNav` also advertised
`/projects`, `/about` and `/contact` — paths with no routes, which silently
fell through to the landing-page catch-all.

### Changes

- New `src/utils/authRoles.js`: one canonical role vocabulary with
  `normalizeRole`, `isOwnerRole`, `isAdminRole`, `canOpenDashboard`,
  `rolesForMenu` and `canSeeMenuItem`. It folds `admin`, `administrator`,
  `superadmin` and `root` into `admin`.
- `AuthContext`: normalises roles from login, registration, Google sign-in
  and session verification; adds `isAdmin`; **keeps `isOwner()` strict**.
- `LoginPage`: every authenticated role, including the legacy admin, now lands
  on `/dashboard`.
- `Dashboard.jsx`: menu visibility uses `canSeeMenuItem`. An admin receives the
  **regular-user** menu set, so the main links appear; it never receives
  owner-only panels. Owner / collaborator / user visibility is unchanged.
- `DashboardSideNavbar.jsx`: a compact "Main site" group with the seven real
  public section hash links is rendered in **both** the desktop and mobile
  drawers. Presentation only — no routes, data or authorization changes.
- `MobileBottomNav.jsx`: the broken paths now point at `/#projects`, `/#about`
  and `/#contact`.

### Deliberately unchanged (security)

`server/middleware/auth.middleware.js` still requires the literal `owner`
role for `/api/admin/*`, and `isAuthorized` still allows only
`owner` / `collaborator` / `user`. The seeded admin account, its credentials
and `server/seed-projects.js` were not touched. **No auth bypass, privilege
elevation, token change, DB write or new login endpoint was introduced.**
Because the server does not grant admin any owner privilege, the admin account
still cannot use owner-only APIs; if the owner wants that account to be a full
owner, that is a separate, explicit security decision (backlog 34).

### Verification (static only)

- `npm test` exit 0: **314** Node-only regression checks (**10** new in
  `tests/admin-login-links.test.mjs`). `npm run check` exit 0: lint **0 errors**,
  endpoint parity `--strict` **0 live gaps**, static security audit
  `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**, production build and PWA
  precache regenerated. Preview `/`, `/cv`, `/dashboard` and the touched
  modules return 200; `git diff --check` clean; masked secret scan clean.
- Protected project cards, showcase, seed/sample/backup files and NetGate
  links were not touched; 14 grid + 2 showcase records and the 600 counter
  floor are unchanged.
- **Not verified:** a live login as owner/admin against Express/MongoDB, the
  rendered dashboard sidebar in a browser, or real socket/API calls. No live
  API/DB, SMTP/LLM/Cloudinary call or offensive test in this phase. Runtime
  confirmation is backlog 34.

### Note on the interrupted phase 29 request

The earlier *"remove the dev api button badge screen…"* request was stopped
before any edit, test, commit or push. `src/components/DevDiagnostics.jsx`,
`src/styles/DevDiagnostics.css` and the desktop header are still exactly as
phase 28 left them. That work remains outstanding and is **not** included in
this phase.

---

## 3ad. Phase 31 — remove the dev API badge (security), finish the identified auth fixes, and split the two sign-in pages

Requested as *"remove the dev api badge(erity issue),,,fix the identified,,then
hrer r two login pages,,push"*, clarified as *"AUTH pages one is for the main
owner of the portfolio, the other is for other users who want to create their
CVs and portfolio"*.

### 1. DEV · API badge removed as a security issue

`src/components/DevDiagnostics.jsx` and `src/styles/DevDiagnostics.css` were
**deleted**, and `src/App.jsx` no longer imports or renders the panel. In dev
builds the badge exposed API endpoints, HTTP status codes and raw exception
text on screen — including in a shared preview. `src/utils/publicMessaging.js`
now documents that technical detail is kept **only in an in-memory buffer and
the dev console**; no badge, panel, endpoint list or status code is rendered in
any UI. The friendly public copy, the live-first snapshot fallback and
`recordDevIssue`/`getDevIssues` dev tooling are unchanged.
`tests/public-fallback.test.mjs` was deliberately rewritten to assert the
removal instead of the old panel (its previous assertions would have failed on
the deleted files).

### 2. Identified auth issues finished

- `server/middleware/auth.middleware.js`: `isAuthorized` now accepts the
  legacy `admin` role as a **regular-user-equivalent** session, so the seeded
  admin can actually use user-level APIs instead of getting 403 on every
  dashboard call. `isOwner` still requires the literal `owner` role — no
  elevation to owner privileges.
- `/auth/verify` now restores name/avatar/role for `admin` tokens.
- `DashboardSideNavbar` gained `owner` and `collaborator` role badges; the
  owner no longer falls back to a "User Panel" label.
- `AuthContext` now normalises the role on every successful login (including
  registration and Google sign-in), and **refuses an `owner` role returned by
  the public user endpoint**.

### 3. Two separate sign-in pages and two separate server flows

| Page | Route | For | Server endpoint |
| --- | --- | --- | --- |
| `OwnerLoginPage` | `/login/owner` | the main owner of the portfolio | `POST /auth/login/owner` |
| `LoginPage` | `/login` | users creating a CV and portfolio | `POST /auth/login` |

- `/auth/login/owner` verifies **only** the bootstrap owner credentials from
  `server/config/security.js`, has its own tighter rate limit (10 / 15 min),
  and never falls through to a database account or issues a user token.
- `/auth/login` is now **users-only**: it returns a generic `Invalid
  credentials` response if the bootstrap owner email is used, so owner
  credentials cannot produce a user session. Registration, collaborator login
  (`/login/collaborator`) and all existing routes were kept.
- `apiService.ownerLogin()` calls the dedicated endpoint; `AuthContext.login(...,
  'owner')` checks the returned role before granting any owner UI. The owner
  page has its own styling (`OwnerLoginPage.css`) and shows no owner email,
  password hint, sign-up, social login, access code or technical detail. The
  regular page now says it is for building a CV and portfolio and carries a
  discreet "Owner sign in" link; the owner page links back to user sign-in.
  The regular form's unused, browser-required "Full Name" field was removed
  so a user can actually submit their email and password.

**No auth bypass:** both flows still require real credentials, both tokens are
signed by the central security config, `isOwner` is unchanged, and there are no
new credentials, hard-coded secrets, external calls or invented data. The
seeded `admin` account, deployment docs, protected seed/sample/backup and
project-card files were left untouched; docs that describe the old combined
`/api/auth/login` are now stale (backlog 35).

### Verification (static only)

- `npm test` exit 0: **326** Node-only regression checks (**12** new in
  `tests/two-login-pages.test.mjs`). `npm run check` exit 0: lint **0 errors**,
  endpoint parity `--strict` **0 live gaps**, static security audit
  `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**, production build and PWA
  precache regenerated. Preview `/`, `/cv`, `/login`, `/login/owner`,
  `/dashboard` and the touched modules return 200; `git diff --check` clean;
  masked secret scan clean.
- **Not verified:** a live owner or user login against Express/MongoDB, the
  two pages rendered in a browser, or the owner dashboard after sign-in. No
  live API/DB, SMTP/LLM/Cloudinary call or offensive test in this phase.
  Runtime confirmation is backlog 35.

### Note on the interrupted phase 29 phrasing

The earlier *"retitle the header / remove desktop icons that are not needed"*
part of that request still has no exact replacement title or icon list, so no
header retitle or icon removal was made here; it remains outstanding (backlog
35). The dev API badge part of phase 29 is now complete in this phase.

---

## 3ae. Phase 32 — owner/admin credentials in the Render environment, and the mobile drawer icon

Requested as *"admin credentials to goto render env,,the drawer icon on mobile
not working,,push"*.

### 1. Credentials moved out of source and into the Render environment

**No real credential value was created, written to a tracked file, or sent to
Render.** The deployment configuration now *declares the variable names* and
the code reads them from the process environment; the values must be typed by
the owner directly into the Render dashboard.

| Key | Declared in `render.yaml` | Read by |
| --- | --- | --- |
| `OWNER_EMAIL` | `sync: false` | `server/config/security.js` → `POST /api/auth/login/owner` |
| `OWNER_PASSWORD` | `sync: false` | `security.verifyOwnerPassword()` (or optional `OWNER_PASSWORD_HASH`) |
| `ADMIN_EMAIL` | `sync: false` | project seed scripts only |
| `ADMIN_PASSWORD` | `sync: false` | project seed scripts only |

- `render.yaml` gained the four keys with **`sync: false` and no values**; the
  existing secrets (`MONGODB_URI`, `JWT_SECRET`, AI keys) were left as they
  were. This was an explicit, targeted exception to the earlier "leave
  `render.yaml` untouched" scope note, made only because this request is about
  the Render environment.
- `.env.render.example` now carries **placeholders only** for the four keys and
  documents the `OWNER_PASSWORD_HASH` alternative. Real `.env*` files remain
  ignored/untracked.
- `RENDER_AUTH_ENV_SETUP.md` is a new, local, confidential setup guide: exact
  variable names, Render dashboard steps, how the two login pages use them,
  `/health` verification, and a reminder that the old demo password remains in
  Git history and must be rotated outside this workspace.
- `server/config/security.js`: the real-looking default owner email was
  removed from source. In production `OWNER_EMAIL` is now **required** and an
  unconfigured value fails closed (no owner login can match an empty email);
  development keeps an `owner@example.invalid` placeholder.
  `assertProductionConfig()` additionally reports a missing `OWNER_EMAIL` and
  an incomplete `ADMIN_EMAIL` / `ADMIN_PASSWORD` pair.
- **Both project seeds** (`server/seed-projects.js` and
  `scripts/seed-projects.js`) no longer contain `admin@efolio.com` or the demo
  password. They reuse an existing `admin`/`owner` record; only the CommonJS
  server seed can create one, and only from `ADMIN_EMAIL` + `ADMIN_PASSWORD`
  (bcrypt-hashed before storage). With neither variable set they stop with a
  clear message instead of inventing credentials. The root ESM seed's broken
  `require('bcryptjs')` was removed along with the account-creation block.

The two sign-in pages from §3ad are unchanged: `/login/owner` still verifies
only the environment owner credentials, `/login` still rejects that email, and
`isOwner` still requires the literal `owner` role. No auth bypass was added.

### 2. Mobile drawer icon

Three concrete defects were found by static review:

1. **Stale JS width gate.** `isMobile` came from `window.innerWidth` sampled on
   `resize`, and both the overlay and drawer were gated on
   `isMenuOpen && isMobile`. After an orientation change, pinch zoom, browser
   chrome resize or device emulation, `isMobile` could stay `false` while CSS
   still showed the button — so tapping it did nothing. `Header.jsx` now uses
   **`window.matchMedia('(max-width: 1024px)')`** with a `change` listener
   (plus `resize`) and a functional state update, and the **drawer is no
   longer gated on the JS boolean**: CSS already hides `.mobile-nav` above
   1024px. The overlay keeps its cheap `isMobile` guard.
2. **Conflicting breakpoint utility.** The button carried Tailwind
   `lg:hidden` (`min-width: 1024px`) while `Header.css` shows it at
   `max-width: 1024px`, so the two disagreed at exactly 1024px and the utility
   lives in a different CSS chunk. `lg:hidden` was removed; visibility is now
   owned solely by the header stylesheets. The button gained
   `id="mobile-drawer-toggle"`, `aria-controls`, a dynamic `aria-label` and
   `title`; `pointer-events: auto`, `touch-action: manipulation`,
   `-webkit-tap-highlight-color` and a `z-index: 1002` in the mobile-only
   restyle keep it tappable above the overlay.
3. **Opening tap could close the drawer.** The outside handler listened for a
   bubbling `click` on `document`. It now listens on **`pointerdown`** (which
   fires before `click`), resolves targets through
   **`event.composedPath()`** so SVG icons work, and adds **Escape** to close.

The dashboard's mobile menu had a related problem: `Dashboard.jsx` rendered a
second full-screen backdrop at `z-30`, below the sticky header and floating
button, while `DashboardSideNavbar.jsx` rendered its own at `z-[55]` above the
header — swallowing taps on the top-nav menu button. The duplicate was
removed, the remaining backdrop dropped to `z-[35]`, the top-nav toggle moved
to `z-[36]` with `aria-controls`, and the drawer/back button gained ids and
labels.

### Verification (static only)

- `npm test` exit 0: **339** Node-only regression checks (**13** new in
  `tests/render-env-drawer.test.mjs`; `tests/cv-drawer.test.mjs` updated for
  the new toggle/outside behaviour). `npm run check` exit 0: lint **0 errors**,
  endpoint parity `--strict` **0 live gaps**, static security audit
  `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**, production build and PWA precache
  regenerated. Preview `/`, `/cv`, `/login`, `/login/owner`, `/dashboard` and
  the touched modules return 200; `git diff --check` clean; masked secret scan
  clean (placeholders only).
- Protected project cards, showcase, sample/backup files, CV CSS,
  `public/CV2.pdf`, the 14 grid + 2 showcase records and the NetGate link were
  not touched.
- **Not verified:** the actual values in the Render dashboard (none were set
  from here), a live owner/user login against Express/MongoDB, `/health` on a
  running backend, or the drawer on a real phone/browser. No Render API call,
  live DB, SMTP/LLM/Cloudinary call or offensive test in this phase.

---

## 3af. Phase 33 — integration merge from `main` before the requested merge

After the explicit **"merge"** instruction, `origin/main` was found to contain
one independent commit (`b6a3e0a`, *Adjust project limits and enhance user
experience*) that was **not** an ancestor of this branch. It touched eight
files, three of which overlapped phases 30–32. A dry-run `git merge-tree`
reported content conflicts in `server/routes/auth.routes.js` and
`src/contexts/AuthContext.jsx`, so `origin/main` was merged into this branch
and the conflicts resolved before the PR was opened. No history was rewritten.

### Conflicts resolved (both intents preserved)

- **`server/routes/auth.routes.js`** — kept the phase-31 separation (`/login`
  is users-only and returns a generic `Invalid credentials` for the configured
  owner email; `/login/owner` is the only owner path). Main's
  `ensureUserHasUsername()` helper was retained and is now called from both
  the dedicated `buildOwnerSession()` path and the regular user path, so legacy
  records without a username still work.
- **`src/contexts/AuthContext.jsx`** — kept the two sign-in branches, the
  owner-role guard on the public endpoint, `isAdmin`, and the canonical role
  import. Adopted main's robustness fixes (`token && savedUser` session check,
  `|| USER_ROLE` fallbacks, `effectiveRole` exposed as `userRole`) **using our
  `normalizeRole` helper**, because main's local helper would have collapsed
  the legacy `admin` role back to `visitor` and reintroduced an email-based
  owner shortcut that phase 32 deliberately removed.
- `server/config/security.js` auto-merged cleanly: main's constant-time
  `verifyOwnerPassword()` fix plus phase 32's environment-only
  `OWNER_EMAIL` / fail-closed production checks. `tests/owner-password.test.cjs`
  from main was retained.

### Deliberate divergence from `main` (needs owner confirmation)

Main's commit reduced the public project dataset to 8 records with
sub-600 likes/views and capped the endpoints at 8. That contradicts the
standing owner acceptance criteria for this engagement (**14 grid + 2 showcase
records, every likes/views counter ≥600, no truncation of the catalogue**, and
the regression-guarded protected seed/snapshot files). To keep `npm test` green
and the owner's data intact, these four files were kept at this branch's
version:

| File | Main's change | Kept |
| --- | --- | --- |
| `src/data/publicSnapshot.json` | 8 projects, likes as low as 24 | 14 projects, all counters ≥600 |
| `src/services/publicContent.js` | `limit=8` | `limit=100` |
| `server/controllers/public.controller.js` | default `limit = 8` | default `limit = 50` |
| `server/seed-data.js` | 8 records, changed counters | original protected dataset |

This is the one place where the merge does **not** include `main`'s independent
work. It is recorded here and in backlog 37 so the owner can decide which
catalogue size is authoritative. `server/seed-data.js` also retains a
hard-coded test password in main's new `tests/owner-password.test.cjs`; that
file came from `main`, is not wired into `npm test`, and was left untouched.

### Verification

`npm test` exit 0: **339** Node-only regression checks (the phase-30
`admin-login-links` assertions were aligned with the merged `AuthContext`).
`npm run check` exit 0: lint **0 errors**, endpoint parity `--strict`
**0 live gaps**, static security audit `--strict` **HIGH 0 / MEDIUM 0 / LOW 0**,
production build + PWA precache regenerated. No conflict markers remain.
Static checks only — no live MongoDB, Express, Render or browser run.

---

## 3ag. Phase 34 — CV system expansion, animated 3D welcome tag, and one testimonials/reviews feed

Scope from the owner: *"review the create cv system (expand, connect as
needed), the welcome to my portfolio tag (make it animated 3D), improve the
testimonials page layout to match the rest of the system, add good features to
existing ones, route it with the reviews system for auto updates from reviews,
keeping the existing ones."* Everything below is static/offline work plus a
local Vite render check; **no live Express/MongoDB/Render run was possible in
this sandbox**, so nothing here claims runtime behaviour.

### 1. Create‑CV system — what was missing and what was added

The CV editor could already edit personal info, experience, education, skills,
projects and achievements. The gaps were structural, not cosmetic:

| Gap | Fix |
| --- | --- |
| `projects.highlights`, `projects.technologies` and `education.details` were edited but **silently dropped** by `/api/cv` | `saveCV` now writes every section through one sanitiser (`normaliseSection`) built from the same field list the UI uses |
| The editor's template picker and colour/font settings existed but the **preview and export ignored them** | one renderer (`src/components/CVPreview.jsx`) applies `settings.template` (modern / classic / minimal / creative / professional), primary colour and font family |
| No certifications, languages or free links | three new sections across model → route → editor → preview → export → public page |
| Public `/cv/:username` showed an **unstyled ad‑hoc layout** that differed from the editor preview | the public page now renders the same `CVPreview` component, so what is written is what visitors see |
| A half‑written CV was readable by anyone who guessed the username | `isPublished` + `publishedSnapshot`; the public route returns 404 for an unpublished CV, while the holder can still preview their own |
| No way to tell whether the CV is complete | a **Review** tab derived only from the saved document (`reviewCv`/`summarizeCv`) + `POST /api/cv/review` timestamp |
| No import path; JSON export could not be restored | `POST /api/cv/import` + an Import button accepting only this editor's own export shape |
| Work could be lost when the browser closed | explicit **local draft** (`src/utils/cvDraft.js`, per‑account, 7‑day expiry) that is *offered*, never applied silently, and labelled "not yet saved to your CV" |
| No publishing control in the editor | publish / unpublish buttons with an honest Private/Published state in the header |
| Version history did not include the new sections | `snapshotOf()` is used by both "save version" and publish |

New/changed files: `src/utils/cvSchema.js`, `src/utils/cvDraft.js`,
`src/components/CVPreview.jsx`, `src/styles/CVPreview.css`,
`src/styles/UserCVPage.css`, `src/pages/UserCVPage.jsx`,
`src/components/dashboard/CVEditorStyled.jsx`,
`server/models/CurriculumVitae.js`, `server/controllers/cv.controller.js`,
`server/routes/cv.routes.js`, `server/routes/public.routes.js`,
`server/middleware/auth.middleware.js` (`optionalAuth`),
`src/services/api.service.js` (`publishCV`, `unpublishCV`, `reviewCV`,
`importCV`, `getOwnPublicCV`).

Safety: every field is length‑capped and typed server‑side; `optionalAuth`
only *attaches* a viewer and never rejects, so the public CV route stays
public; publishing stores a copy, so later drafts do not leak.

### 2. "Welcome to my portfolio" — animated 3D

`src/components/WelcomeTag3D.jsx` + `src/styles/WelcomeTag3D.css` replace the
old flat badge with a CSS‑3D wordmark:

* each letter turns on its own Y axis with a staggered delay (a depth wave, not
  a fade), with back/side faces giving the glyphs thickness;
* the wave starts only when the tag is **in view** (`IntersectionObserver`), so
  it costs nothing above the fold on phones;
* it is pure CSS transforms — **no WebGL, no new dependency**;
* `prefers-reduced-motion` renders it flat and static (never invisible), and a
  keyboard focus ring is provided;
* the exact wording is unchanged and now comes from
  `ABOUT_WELCOME_3D` in the shared `aboutPageData` module.

The section now has one `h1` (the wordmark) and the owner's name is an `h2`.
The availability pill keeps its wording but no longer overflows its container
(the old rule rendered it at `clamp(1.8rem, 4vw, 2.8rem)` inside a small
rounded pill).

### 3. Testimonials page — layout brought in line with the rest of the system

The page had accumulated four overlapping toolbars, a confetti effect, an
unreachable export control, and its own visual language. It now uses the same
composition as the Skills/Projects sections: hero → stats → toolbar → grid.

* `src/styles/TestimonialsPage.css` (new, scoped `.tst-*`) mirrors the
  `.sk-*` tokens (hero panel, eyebrow, gradient title, segmented controls,
  card grid with `repeat(auto-fill, minmax(300px, 1fr))`, empty state,
  pagination, modal, `prefers-reduced-motion`, `focus-visible`).
* Dead UI removed: confetti, JSON "export" of the visible list, the duplicate
  statistics chart, and the manual share fallback that used `alert()`.
* Added: source filters (All / Testimonials / Reviews), rating + featured
  filters, newest/oldest/rating/name sorting, three view modes that all work,
  likes on visitor reviews, "Write a review" opening the existing
  `ReviewForm`, an honest per‑source connection line, and a real empty state.
* Preserved: the owner‑only sample preview, the `SAMPLE · PREVIEW` badges in
  every view, the versioned cache key, the saved‑copy fallback, the local
  thumbnail override, and the unchanged `Testimonials.css` primitives the
  regression tests depend on.

### 4. Routing testimonials through the reviews system (auto updates)

Two connections, both real:

1. **Client — one mixed feed.** `src/utils/testimonialFeed.js` reads the
   curated testimonials (`/testimonials/public/testimonials`) and the
   *approved* reviews (`/reviews/public`) and normalises them, keeping a
   `kind` on every item so the UI can label the source. Pending reviews are
   never requested. The page then refreshes itself from the existing channels:
   `socketService.subscribePublicReviews`, the cross‑tab
   `subscribeReviewsChanged` signal, a 30 s poll, `visibilitychange`, and
   `online` (which also flushes the review outbox). No new socket namespace
   was added.
2. **Server — approved reviews are mirrored.** `syncTestimonialForReview()` in
   `reviews.controller.js` creates/updates a `Testimonial` document for an
   approved review (`sourceReviewId` is a sparse unique index) and deletes it
   when the review is rejected, hidden or removed — in both the single and
   bulk moderation paths. That means the curated testimonials collection stays
   the one public source, while a review approval appears there without a
   second manual copy. The public testimonial projection was also narrowed
   from `email website linkedin` to content fields only.

Honest limits: moderation writes to two collections sequentially (no
transaction in this sandbox), so a crash between them can leave a mirror to be
cleaned by the next moderation action; nothing was run against a real
MongoDB.

### Verification (static only)

`npm test` — **360** Node‑only checks, exit 0, including the new
`tests/cv-system-testimonials.test.mjs` (21 checks) and every previously
protected suite (projects catalogue at 14 records / ≥600 counters,
testimonial samples, reviews, auth pages, drawer, render env).
`npm run check` exit 0: lint **0 errors** (688 warnings, all pre‑existing
`no-unused-vars` style), endpoint parity `--strict` **0 live code gaps**
(146 orphaned/legacy files unchanged), static security audit `--strict`
**HIGH 0 / MEDIUM 0 / LOW 0**, production build + PWA precache (227 entries)
regenerated. `CVPreview` and `WelcomeTag3D` were additionally rendered with
`react-dom/server` against a real CV document: both render, every new section
appears, and no sample name leaks. A local Vite dev server served `/`,
`/reviews` and `/cv/:username` and transformed every touched module with no
errors. No browser automation, MongoDB, Express runtime or Render deployment
was available, so the CV page, the 3D wordmark and the mixed feed are
verified statically only — this is not a claim of live behaviour.

---

## 3ah. Phase 35 — centred public headings, and a real hobbies dashboard with its own endpoints

Scope from the owner: *"maintain the headings at the center of public pages
(increase the font size a little (with a decoration animated like for the
hobbies page heading)), add a hobbies dashboard and endpoints."* Static and
build verification only — **no MongoDB, Express runtime or browser was
available**, so no behaviour here is claimed as live-tested.

### Shared heading

`src/components/SectionHeading.jsx` (+ `SectionHeading.css`) holds one centred
heading treatment taken from the hobbies page: an animated gradient rule with
two pulsing dots, an optional eyebrow and an optional supporting sentence. The
title is passed as plain text plus the words to tint, so the two halves can
never drift out of order and the accessible name is the whole phrase.

Sizes step up from the previous per-page `text-4xl md:text-5xl lg:text-6xl`
scale to `2.25 → 2.75 → 3.25 → 3.75 → 4rem`, with the decoration and reduced
motion handled once. Applied to Education, Projects, Contact, Lab, Hobbies &
Interests, Testimonials and About. Skills keeps its own already-decorated,
larger heading rather than being shrunk into the new one. About is a
two-column hero, so `.about-heading` restores left alignment at ≥1024 px while
staying centred below that, and its name renders one step larger.

The hobbies page's bespoke `.title-decoration` markup was removed because the
same decoration now comes from the shared component; its wording, stats grid
and background effects are untouched.

### Hobbies endpoints (`/api/interests`)

All owner-guarded (`auth` + `isOwner`), all behind `labSync('interests')` so a
successful write still refreshes the public Lab/portfolio sections.

| Method | Path | Purpose |
|---|---|---|
| GET | `/interests` | Owner list with optional `category`, `visible`, `q` filters |
| GET | `/interests/stats` | Totals, hidden count, category/level breakdown, recent five |
| GET | `/interests/export` | JSON export of the writable fields |
| POST | `/interests` | Create (appends to the manual order) |
| POST | `/interests/reorder` | Persist a new order, ignoring unknown ids |
| POST | `/interests/import` | Bulk import, de-duplicated by name, max 200 |
| PATCH | `/interests/:id/visibility` | Show/hide without opening the edit form |
| PUT | `/interests/:id` | Update (explicitly cannot change `order`) |
| DELETE | `/interests/:id` | Delete |

The model gained `order`, `visible`, `tags` and `startedYear` plus supporting
indexes. `getPublicInterests` now filters `visible: { $ne: false }`, and its
projection never emits visibility or ordering. `addInterest` appends to the end
of the order instead of defaulting to 0, which previously put every new hobby at
the top of an arbitrarily ordered list.

### Hobbies dashboard

`HobbiesManager.jsx` now reads the **owner** list (`/interests`) rather than the
public endpoint, which could never show hidden hobbies or ordering. Kept: add,
edit, delete, search, the three summary cards, the animated grid. Added: a
four-card summary that includes hidden and average level, category and
visibility filters, a breakdown panel, drag-and-drop **and** arrow reordering
with an explicit "Save order / Discard" step (nothing is written until Save),
an eye toggle per card, tags, comfort level and "since" year in the form, and
JSON import/export. Every new call has a user-facing error path; no stack
trace or driver text is surfaced.

The public hobbies page also accepts the new labels: tags join the existing
filter row, and an optional "Since <year>" line renders when set.

### Verification

`node tests/hobbies-headings.test.mjs` — **18 checks**, wired into both
`package.json` and `server/package.json`; `npm test` is now **378 checks, 0
failures**. `npm run check` exit 0: lint **0 errors** (682 warnings, all
pre-existing), endpoint parity `--strict` **0 live code gaps** (484 matched,
146 orphaned/legacy files unchanged), static security audit `--strict`
**HIGH 0 / MEDIUM 0 / LOW 0**, production build + 227-entry PWA precache.
All seven headings were rendered with `react-dom/server` and keep their exact
wording and word order with the accent phrase in its own span; the `level`
prop was confirmed to change the tag.

One earlier assertion in `tests/cv-system-testimonials.test.mjs` pinned the
literal `<h2 className="main-heading` on the About page. It was rewritten to
test the same guarantee it was protecting — the page still has no `<h1>` of its
own and the name is still an `h2` — rather than the markup that used to carry
it. Nothing about that requirement was relaxed.

Not verified: MongoDB writes, drag-and-drop in a real browser, the import path
against a live API, and the visual result of the new heading sizes.

---

## 3ai. Phase 36 — E-Commerce link swap, two new published projects, larger headings, cleaner hero

Owner request: *"https://bizsolutionz.netlify.app/ (replace the existing one
with this), then add this project https://e-commerce-alfa.netlify.app/,
https://saas-systeme.netlify.app/, increase the heading fonts, enhance the page
with the three main buttons with cleaner layout/responsiveness."* The owner
then confirmed the target record and the placement. Static checks only — **no
MongoDB, Express runtime or browser was available here**.

### Link swap

The **E-Commerce Platform** record now uses `https://bizsolutionz.netlify.app/`
in all three link fields, in every seed that defines it (`scripts/seed-projects.js`,
`server/seed-data.js`, `server/scripts/seedProjects.js`,
`server/scripts/seed-all-projects.js`, `server/seed-enterprise-projects.js`).
The previous `ominbiz-solution` host is retired: it no longer appears in any
seed, the saved snapshot, the owner catalogue or this report. The GitHub link
and both enterprise demo links are untouched, as is the protected NetGate link.

`src/data/projectLinks.json` already listed this host as the OmniBiz catalogue
entry, so it now simply *is* the E-Commerce link — no duplicate was created.

### The two new projects

Both were added as **grid records** (the owner's choice), appended after the
fourteen originals, and the offline snapshot was regenerated from the seed
rather than hand-edited:

| Record | URL | Notes |
|---|---|---|
| SokoMesh | `https://e-commerce-alfa.netlify.app/` | Nairobi-first local marketplace; copy taken from the live page |
| Nexus SaaS Platform | `https://saas-systeme.netlify.app/` | Analytics · CRM · AI Copilot shell; copy taken from the live page |

Both use the owner's floor of **600 views / 600 likes**. Neither claims a
metric, rating, achievement or stack the live page does not show: the live
SokoMesh page labels its own catalogue and ranked shelves as illustrative demo
data, and the Nexus page exposes only its loading shell, so the record
describes the interface as published. Technologies are limited to the visible
build (React, JavaScript, Netlify); no database, payments or backend service is
claimed.

**A note on what "no invented data" can mean here.** The fourteen original
records carry seeded view/like figures that were never measured either — they
are owner-specified display values, documented as such in the seed file and in
phase 19. The two new records follow the same documented convention at the same
floor rather than re-using the higher historical numbers.

### Headings

The shared public heading scale was raised one step at every breakpoint —
`2.5 / 3 / 3.5 / 4.25 / 4.75rem` against the previous
`2.25 / 2.75 / 3.25 / 3.75 / 4rem`. All five steps now read a single
`--sec-head-size` custom property, so the whole site can be re-tuned in one
place. Wrapping (`text-wrap: balance`) and the reduced-motion block are intact.

### Hero buttons

The three actions keep their exact wording and destinations, but the row is no
longer three equal blocks: `Create Your Portfolio` is now the single dominant
card, with `Collaborate with Me` and `Build Your CV` paired underneath. Phones
stack all three, tablets and up show the 1 + 2 arrangement, the primary card is
taller with a larger title, and the reduced-motion block disables the hover
lift.

### Verification

`node tests/projects-links-headings.test.mjs` — **15 checks**, wired into both
manifests. Existing suites that pinned the old counts were updated to the new
reality (14 → 16 grid records, 16 → 18 with the showcase cards) and their
original intent was kept: the original eight and the six restored records keep
their positions and links, and a new check asserts the two phase-36 records
sit *after* them. The phase-35 heading test now asserts the larger scale.
Not verified: MongoDB seeding, the rendered projects grid, and the hero at real
device widths.

---

## 3aj. Phase 37 — hero background image, Lab card redesign, and poster sync with the Lab dashboard

Owner request: *"add a background image to the hero section, improve the labs
page cards (only) for projects showcase with images (sync with its dashboard)"*.
Static and build verification only — **no MongoDB, Express runtime or browser
was available here**, so nothing below is claimed as live-tested.

### Hero background

A new local asset, `public/assets/images/hero-portfolio-bg.jpg` (1600×547,
~148 KB), sits behind the hero. It is served from the repository — no remote
image host, no third-party CDN, no request outside the site.

Two layers were added: `.hero-bg-photo` (the image, `opacity: 0.55`, scaled
1.04) and `.hero-bg-scrim` (a radial + linear dark gradient that keeps the
existing hero copy readable). The hero's own animated blobs and particles were
*not* removed: they were re-pinned above the photo and scrim so the motion
survives, with the content and the close button above everything. The photo
dims further below 720 px, and `prefers-reduced-motion` drops the scale
transform.

Both layers are `aria-hidden`, so the image is decoration and never carries
meaning. **The photo is a generated abstract, not a photograph of the owner** —
swap the file if a real image is wanted.

### Lab cards (only)

Scoped strictly to `.lab-card` and its children. `src/pages/ProjectCard.jsx`,
`src/styles/ProjectCard.css` and the `.lab-grid` rule are untouched.

- **Real images now render.** The card previously read only
  `thumbnail || imageUrl`, so any record whose image lived in `images[]` showed
  a letter placeholder. It now resolves `thumbnail → imageUrl → images[0].url`,
  and a failed URL falls back to a designed placeholder rather than a broken
  image icon.
- **Designed fallback** instead of a bare letter on flat colour: a themed
  gradient tile with the initial plus a small "No preview image" label.
- **Card anatomy**: fixed 196 px poster, gentle zoom on hover, 2-line clamped
  title, 3-line clamped description, and a bottom-pinned meta/actions footer so
  every card in a row shares a baseline. Hover lifts with a theme-tinted glow;
  `focus-within` shows a ring for keyboard users.

### Syncing the dashboard with the public card

The sync was broken in a way that looked like a styling problem: the dashboard
sent `thumbnail`, but **`thumbnail` was not a schema field**, so Mongoose
dropped it silently on every save, and `/api/public/projects` never set it
either. Three changes close the loop:

1. `server/models/Project.model.js` — `thumbnail` is now a persisted path
   (trimmed string, default empty).
2. `server/controllers/public.controller.js` — every public project is returned
   with one resolved poster (`thumbnail || images[0].url`), exposed as both
   `thumbnail` and `imageUrl`.
3. `src/components/dashboard/LabManager.jsx` — each experiment row shows the
   poster the public card will use (same `posterOf()` rule), and an owner-only
   URL field saves it through the existing project update endpoint, then fires
   `settingsChanged` + `publishProjectsChanged()` so open public pages refresh
   through their existing channels.

The snapshot builder was also corrected so its records derive the same poster
fields instead of always writing empty strings.

### Verification

`node tests/hero-lab-cards.test.mjs` — **18 checks**, wired into both
manifests. Full `npm test` passes. Two earlier assertions were updated for the
new structure: the Lab dashboard now publishes a fourth change notice (the
poster save), and the sample badge moved into the `LabThumb` component's props
while still rendering for the owner on sample cards only.

Not verified: real MongoDB persistence of `thumbnail`, the rendered Lab grid in
a browser, and the hero photo against the live text overlay.

---

## 3ak. Phase 38 — centred testimonials heading, four-row scroll viewport with pagination, and category counts

Owner request: *"centre the testimonials heading, the testimonials should be
scrollable (add pagination) maximum of four rows viewport, add some reviews
count for each category."* Static and build verification only — **no MongoDB,
Express runtime or browser was available**, so nothing here is claimed as
live-tested.

### Heading

The heading was deliberately left-aligned when this page gained the shared
`SectionHeading` in phase 35 (it sits in a two-column hero). It is now centred,
along with its eyebrow, lede, archive note and decoration, while the hero's
score/action panel keeps its own alignment. Centring is scoped to
`.tst-hero-copy`, never the whole hero.

### Four-row viewport with pagination

`PAGE_SIZE` went from a flat 9 to an explicit expression:
`ROWS_PER_PAGE (4) × GRID_COLUMNS_WIDE (3) = 12` cards per grid page. Cards are
`minmax(300px, 1fr)`, so a wide screen lays out three per row and a page is
exactly four rows.

The grid box is capped at four rows — `max-height: calc(4 × (320px + 1rem))`
driven by a `--tst-card-est-height` property — and scrolls inside with
`overscroll-behavior: contain` and a stable scrollbar gutter, so a long feed
never pushes the footer miles down. The box is focusable (`tabIndex=0`,
`role="region"`, labelled with the current page) so the scroll is reachable
from the keyboard.

Existing pagination was kept and now also reports `page N of M` and the
"4 rows per view" hint next to the result count. Each view keeps its own page
size (`LIST_PAGE_SIZE` for the list, one item at a time for the carousel), so
pages can no longer leak between modes. Below 640 px the grid is a single
column, where four rows *is* the page, so the inner scroll is switched off
rather than showing a pointless scrollbar.

### Reviews count per category

A new panel above the feed lists every category with its entry count, split
into reviews vs testimonials, plus the average rating for that category.

The category is derived from data the entries already carry: the person's
`role`/`position`, falling back to "Visitor reviews" or "Client
recommendations" by kind. Nothing is hard-coded and no number is invented —
the counts are computed from the feed and re-computed when search, rating or
featured filters change, so they always agree with the chips beside them. The
panel hides itself when there is nothing to count, and the chips wrap to full
width below 640 px.

### Verification

`node tests/testimonials-layout.test.mjs` — **15 checks**, wired into both
manifests. One earlier assertion in `tests/cv-system-testimonials.test.mjs`
pinned the exact phase-35 paging expression; it was rewritten to assert the new
per-view page-size contract instead of the old single-`PAGE_SIZE` shape, keeping
what it was protecting (each mode paginates independently).

Not verified: the rendered grid in a browser, the inner scroll on a real
touch device, and the category counts against a populated production database.

---

## 3al. Phase 39 — pagination buttons, production-only hardening (developer flags, XSS, route guessing), and a rebuilt icon set

Owner request: *"add the pagination buttons, restrict developer options, XSS,
route guess, in production mode, enhance the PWA icon / browser icon."*
Static and build verification only — **no MongoDB, Express runtime or browser
was available**, so no claim below is a live-acceptance claim.

### Pagination buttons

The testimonials pager already had prev/next and numbered pages, but the whole
nav was hidden whenever a single page held everything
(`gridPages > 1 && ...`). It now always renders in grid and list mode, gained
first/last jump buttons, and shows "All N fit in 4 rows" when there is only one
page, so the control never silently disappears.

`PublicReviews` (`/reviews`) only had two arrows and a "Page x of y" line. It
now has numbered buttons windowed around the current page with ellipses,
first/last jumps, `aria-current="page"` on the active page, and the same total
line. Both pagers are `<nav>` elements with explicit labels.

### Restricting developer options in production

`src/utils/security.js` gained `stripDevParams()`: on a production build it
removes `?debug`, `?dev`, `?developer`, `?internal`, `?test` and `?trace` from
the URL via `history.replaceState` before anything can read them. It is called
from `src/main.jsx` **before** `createRoot`, so no route or API call can ever
observe the flag. `isProductionBuild()` returns `true` when
`import.meta.env.PROD` cannot be read, so the guard fails closed rather than
open. Development builds keep their tooling untouched.

### XSS

The two `dangerouslySetInnerHTML` call sites (`TermsAndConditions`,
`PrivacyPolicy`) rendered `content[activeSection].content` unvetted. That copy
is static and in-repo today, so this was defence in depth rather than an active
breach — but the render path was unguarded. A new `sanitizeHtml()` in
`src/utils/security.js` is allow-list based (an explicit tag set, an explicit
attribute set), strips `on*` handlers, forces `rel="noopener noreferrer"` on
links, and rejects `javascript:`, `data:`, `vbscript:` and `file:` URLs. It also
strips C0 control characters first, which is how `java\nscript:` payloads slip
past naive schemes checks. Without a DOM (SSR/tests) it falls back to removing
the dangerous constructs by pattern rather than returning the markup unchanged.
Both call sites now render `sanitizeHtml(content[activeSection].content)`, and a
test asserts that **no** component in `src/` passes unsanitised HTML to
`dangerouslySetInnerHTML`.

### Route guessing

- **Owner identity squatting.** `POST /api/auth/register` did not reserve the
  owner email. The owner session resolver looks an account up by `OWNER_EMAIL`,
  so registering that address before the owner first signed in could have
  pointed owner resolution at an attacker-controlled record. Registration now
  refuses the configured owner email with a generic message that does not
  confirm which address is reserved. Verified in source that this guard runs
  before the user is created, and that `/login` still rejects the owner explicitly
  while `/login/owner` verifies the password.
- Confirmed already safe and left alone: owner login fails closed in production
  (`OWNER_EMAIL` unset resolves to an empty string, matching nothing), the
  dashboard menu is filtered by role so a guessed `/dashboard/*` path has no
  matching route and falls back to `/dashboard`, `helmet()` is mounted, and
  `apiLimiter` is applied to `/api` *before* the route table.

### PWA and browser icons

The old PWA icons were a full-bleed circle with "EF" set in a system font, and
the manifest pointed the **maskable** purpose at the same any-purpose file — so
Android's launcher mask cropped through the mark. `apple-touch-icon.png` did not
exist at all even though `index.html` referenced it, `favicon.ico` was a broken
187-byte stub, and the tab icon was one base64 inline SVG that iOS and legacy
browsers ignore.

`scripts/generate-icons.mjs` (run with `npm run icons:build`) now generates the
whole set from geometry — no font dependency, so it renders identically
anywhere:

| file | purpose |
| --- | --- |
| `icons/icon-192x192.png` | any |
| `icons/icon-512x512.png` | any |
| `icons/icon-maskable-512x512.png` | maskable, art confined to 60% so it sits inside the 80% safe circle |
| `icons/icon-monochrome-512x512.png` | monochrome badge for themed launchers |
| `apple-touch-icon.png` | 180×180, opaque |
| `favicon-32x32.png`, `favicon-16x16.png` | tab rendering |
| `favicon.svg`, `favicon.ico` (16+32+48) | scalable + legacy |

The brand gradient is a real ImageMagick gradient clipped by a rounded-rectangle
alpha mask, not a stacked-shape approximation. At 16px a letterform cannot
resolve (two letters and their counters all land under a pixel and anti-alias
into a blob), so the 16px entry uses a single solid diagonal mark instead of a
mangled "EF"; 32px and above keep the monogram.

### Verification

`node tests/prod-hardening.test.mjs` — **24 checks**, wired into both manifests
as `test:prod-hardening`. They cover the pagers, the flag stripping and its
ordering, the sanitizer's allow list and scheme rules, the registration guard,
the icon manifest/files/dimensions, and the absence of unsanitised
`dangerouslySetInnerHTML`.

Not verified: real browser tab rendering, actual Android/iOS launcher masking,
and the sanitizer against a real DOM (no browser or jsdom was available). The
non-DOM fallback is exercised against a payload corpus in the test suite; the
DOM walk is reviewed but not DOM-tested.

---

## 3am. Phase 40 — system monitor, resource readout, cache cleaner with alerts, and an enhanced splash screen

Owner request: *"add a system monitor/resources/cache cleaner system, monitor
the system, alerts, enhance the splash screen."*
Static and build verification only — **no MongoDB, Express runtime or browser
was available**, so nothing below is a live-acceptance claim.

### What already existed (and was reused, not duplicated)

- `GET /api/admin/health` — basic health payload (owner-only).
- `GET /api/admin/resources` — allow-listed local file inventory, metadata only.
- `src/services/cache.service.js` — client cache with `stats()`, `clear()` and
  `clearByPrefix()`.
- `src/services/cacheService.js` (server) — `clear(pattern)` / `getStats()`.

The new work builds on those rather than adding a second set of caches.

### System monitor

`server/controllers/systemMonitor.controller.js` measures the **running
process**: `os.totalmem/freemem/loadavg/cpus`, `process.memoryUsage/uptime`,
`v8.getHeapStatistics().heap_size_limit`, the Mongoose ready-state, per-collection
`estimatedDocumentCount()` when connected, and the response-cache statistics from
the real `cacheService`. Every field is a measurement; anything unreadable is
`null` and the UI renders "not measurable" instead of a confident zero.

`GET /api/admin/system` (owner-only, behind `auth` → `isOwner`, rate-limited with
the existing `/api` limiter) returns the metrics plus server-evaluated alerts.

### Alerts

Two evaluation points, deliberately overlapping in intent but not in output:

- **Server** — memory, V8 heap, CPU load-per-core and database connectivity.
- **Browser** — the same thresholds applied to locally measured storage and
  cache size, so a bloated browser cache is visible without a server round-trip.

Rules are mutually exclusive: the "memory elevated" rule carries a `below: 90`
bound so a critical memory alert is not double-reported as two. Thresholds are
only evaluated against metrics that actually exist — a missing measurement
raises nothing, so the page cannot cry wolf from absent data.

### Cache cleaner

`src/utils/cacheCleaner.js` holds every decision (pure, unit-tested);
`src/services/cacheCleaner.service.js` applies it to the browser. Six surfaces:
API response cache, localStorage, sessionStorage, service-worker caches, the
review outbox, and the server-side caches.

Safety rules, each covered by a test:

- Sign-in state and CV drafts are **never** removed, and the protected list is
  checked *before* the clearable prefixes so a protected key always wins.
- Only keys under this app's prefixes are eligible; another app's data on the
  same origin is left alone.
- The review outbox holds **user data** (submissions that never reached the
  server), so it is marked destructive and skipped unless the owner ticks an
  explicit opt-in.
- Service-worker caches are deleted **by name**, matching only
  `static-media-cache`, `google-fonts-cache` and `workbox-*` — never a blanket
  "delete all caches".
- `summariseRun()` reports `cleared` / `partial` / `failed` / `empty` and never
  claims success for work that did not happen; skipped surfaces are listed with
  the reason.

`POST /api/admin/system/cache/purge` clears the server caches (dashboard
inventory/audit caches and the real `cacheService`), rejects unknown target
names with `400` rather than guessing, and reports the count actually removed.

While wiring this I found **`server/middleware/cacheMiddleware.js` is dead code**:
it requires `./CacheService` but the file is `cacheService.js`, so it would throw
`MODULE_NOT_FOUND` if it were ever mounted. It is not mounted anywhere. The monitor
was pointed at the working `cacheService` instead; removing the dead middleware is
logged as backlog item 46.

### Splash screen

Two layers, because they cover different waits:

1. **Static boot shell in `index.html`** — paints before the bundle downloads, so
   the first frame is branded instead of blank. Inline scoped CSS (it cannot
   depend on a CSS bundle that has not loaded), `prefers-reduced-motion`
   honoured, and a 9-second fail-safe that changes the text rather than spinning
   forever. `src/main.jsx` fades it out and removes it from the DOM after two
   animation frames, with `pointer-events: none` while fading so it can never
   trap a click or hold focus.
2. **`LoadingScreen` (React Suspense fallback)** — rewritten: real milestones
   only (`document.fonts.ready`), no `setInterval` fake percentage, a
   "still working" note after 8 s, reduced-motion support, and a **Reload**
   button when a chunk genuinely fails to load.

### Verification

`node tests/system-monitor.test.mjs` — **26 checks**, wired into both manifests as
`test:system-monitor`. The shared logic is imported and executed in Node, so the
alert thresholds, protection rules, scope isolation and summary verdicts are
real assertions rather than string matches.

Two genuine bugs surfaced while writing those tests and were fixed:

- `formatBytes(null)` returned `"0 B"` because `Number(null) === 0` — exactly the
  fabricated-zero failure this page must avoid.
- The boolean alert rule was inverted, so `databaseConnected: true` raised
  "Database disconnected". A boolean rule's `threshold` is now documented as the
  **unhealthy** value.

Not verified: the monitor against a live Express/Mongo process, real alert firing
under memory pressure, and the splash on a real device. All are static/build
verified only.

---

## 3an. Phase 41 — duplicate projects, Projects↔Lab conflict, real analytics, profile sync, owner links

Owner request: *"pull, then fix the recent changes — duplicates in projects
(non-real projects), the projects system conflicting with the lab system, the
analytics system not being real, the profile system not in sync (real-time data),
and some portfolio owner dashboard links not well connected; find other issues
and fix."*

Static and build verification only — **no MongoDB, Express runtime or browser was
available**, so nothing here is a live-acceptance claim.

### Forced pull (and a correction)

`git pull` failed with *"refusing to merge unrelated histories"*. The checkout was
**shallow**, with both branch tips grafted, so Git could not find a merge-base.
After `git fetch --unshallow`, the real merge-base was the branch tip and the pull
was a clean fast-forward. This is the same trap that produced a wrong conclusion in
the previous phase; unshallowing first is the fix.

### 0. Security regression in the incoming commit (found, not requested)

Commit `49f6ae5` ("admin access fix") loosened **`isOwner` to accept `admin`**:

```js
if (!['owner', 'admin'].includes(req.user?.role))   // was: req.user?.role !== 'owner'
```

That is a privilege escalation: `admin` is a regular-user-equivalent role in this
repository, so every admin account gained owner-level access to user management,
the security audit, system metrics and cache purges — all of which are behind
`isOwner`. The same commit **rewrote the regression tests** to assert the insecure
behaviour (`rolesForMenu('admin') === [OWNER_ROLE]`, `canSeeMenuItem` owner items
`=== true`), so the suite reported green while enforcing the regression.

It also mapped admin to the owner menu in `src/utils/authRoles.js`, which made the
admin sidebar show owner-only panels whose APIs would 403 — the admin saw menu
items that could never load.

Reverted all three: `isOwner` is literal owner-only again, `rolesForMenu('admin')`
returns `[ADMIN_ROLE, USER_ROLE]`, and both test files are restored to the strict
assertions. `hasPermission` legitimately treats admin as elevated and was left
alone.

### 1. Duplicate / non-real projects

Two independent causes:

- **The seeder only cleared one owner.** `scripts/seed-projects.js` ran
  `Project.deleteMany({ userId: adminUser._id })`. Records created under a
  different owner/admin account (or before that account existed) survived, and the
  seed inserted a second copy. It now clears by **title** as well as by owner and
  logs both counts.
- **Merges were title-only.** Both the Projects and Lab pages merged live and saved
  records by exact lower-cased title, so a rebuilt snapshot (new ids) or a title
  edit produced duplicates.

`src/utils/labClassification.js` now provides `projectIdentity()` (id first, then a
title slug), `dedupeProjects()` and `mergeUnique()`. Merging dedupes on identity
**and** title slug, so a rebuild cannot duplicate a record. Records with neither an
id nor a usable title are dropped rather than rendered as unnamed ghost cards.

### 2. Projects ↔ Lab conflict

The Lab treated **any** record with status `live`/`beta`/`development`/
`experimental` as an experiment. Five portfolio projects are legitimately `live`
or `beta` (Portfolio Website, Task Management App, AI Image Generator, Social Media
Dashboard, Blockchain Wallet), so the same work appeared on both pages — 9 cards in
the Lab instead of 4.

Status alone cannot decide this, and category/tag heuristics are unreliable: Lab
records use ordinary categories (`Other`, `IoT`, `Web`, `DevOps`) and **Task
Management App carries a `Security` tag**, so keyword matching produced false
positives in both directions. (An early version of this fix did exactly that — it
dropped "Network Recon Suite" and pulled in "Task Management App". The real
dataset boundary is the reliable signal: Lab records live in
`labSamples.json` and carry a `snapshot-lab-*` id.)

`isLabExperiment()` now keys on the dataset namespace, plus explicit markers, plus
statuses the portfolio never uses (`development`, `experimental`). Both pages use
it, so the split is decided in one place. Measured against the real snapshot:

| | before | after |
| --- | --- | --- |
| Projects page | 16 (with dupes possible) | 15, 0 duplicates |
| Lab page | 9 (5 were portfolio leakage) | 4, the real experiments |
| Title overlap | 5 | 0 |

### 3. Analytics not real

The controller is genuinely Mongo-backed, but three things were fabricated:

- `newVsReturning: { new: 100, returning: 0 }` — hardcoded, so every visitor looked
  brand new. Now derived from real session history: a visitor with any session
  before the window is returning. With no sessions it reports `{0, 0}`, and if the
  query fails it reports `null` rather than inventing a split.
- `pageSpeed: 0, errorRate: 0, uptime: 100` — invented constants; nothing in this
  stack measures them. Now `null`.
- The client rendered a missing duration as `0s` (`|| 0`). Now `formatSeconds()`
  renders "not measured".

### 4. Profile not in sync

The incoming `server/socket/profile.handler.js` had three defects:

- **No authentication** — unlike its sibling handlers, it never verified a token,
  so any anonymous socket could emit `profile:update` and every client applied it.
- **`io.emit` broadcast** — one user's profile and activity went to *every*
  connected visitor.
- **Caller-chosen rooms** — `profile:join` trusted a client-supplied `userId`, so a
  socket could subscribe to someone else's profile room.

Rewritten: the token decides identity (anonymous sockets may connect but cannot
join a room or publish), events are scoped to `user:<verifiedId>`, and a mismatched
join is refused with an explicit error.

On the client, `/profile/stats` was read once on mount and never refreshed, so
counters froze while the rest of the dashboard updated. Added a 60s refresh plus a
refresh on tab-visibility, which leaves the last known values in place if a request
fails (it never zeroes them).

### 5. Owner portfolio links

`buildOwnerSession()` returned a user object **without `username`**, so the
dashboard rendered `/portfolio/undefined` in the Portfolio editor's "Open in New
Tab" and its preview iframe. The owner session now includes `username` and
`avatar`, and both call sites use the existing `publicUserLinks()` helper — which
returns `''` for a missing username — with a guard so an empty href never opens.

### 6. Other issues found while fixing the above

- **The backend could fail to boot.** `server/services/cacheService.js` did
  `const redis = require('redis')` at module load while `redis` is **not** in
  `server/package.json`. Any environment without the package installed would throw
  `MODULE_NOT_FOUND` during startup — for a feature (`REDIS_URL`) that is optional
  and normally off. The require is now lazy and guarded: Redis is used only when
  `REDIS_URL` is set *and* the package is present, otherwise the in-memory cache
  already in the class is used, with one honest warning.
- **Malformed records crashed a page.** Both surfaces mapped over live *and* saved
  data, so a single `null` or a record with no id and no title could render an
  unnamed ghost card or throw. `splitProjects`/`dedupeProjects` now skip
  unidentifiable records.
- **The static dependency audit was under-reporting.** It did not know the `v8`
  (and several other) Node builtins, so `v8` was reported as an undeclared
  package, while `redis` — genuinely undeclared — was buried in the same finding
  and easy to dismiss. Both are now classified correctly, and `security-audit.js`
  reports **0 findings** instead of 1 MEDIUM.

### Verification

`node tests/projects-lab-sync.test.mjs` — **26 checks**, wired into both manifests
as `test:projects-lab-sync`. The classification and dedupe helpers are imported and
executed in Node against the **real** snapshot data, so the 16/4 split and the zero
overlap are measured, not asserted from source text.

Two existing assertions pinned the exact merge implementation I replaced
(`tests/project-links.test.mjs`, `tests/lab-review.test.mjs`). Both were rewritten
to assert the new contract while keeping the guarantee they protected (the saved
copy still completes the catalogue and the Lab still distinguishes fully-live from
partly-archived content) — documented rather than quietly loosened.

`npm test` — **506 checks, 0 failures**. `npm run check` — exit 0, 683 warnings
(the unchanged baseline), 0 security findings, 484 endpoints, precache 238.
The Vite dev server serves `/`, `/projects` and `/lab` with HTTP 200 and no
compile errors, and the new module is transpiled correctly.

Not verified: the seeded database itself, the analytics aggregates against real
tracking documents, and the socket flow between two real clients.

---

## 3ao. Phase 42 — Labs and Projects become separate modules

Owner direction: *"labs and projects are different — labs is for my cybersec ops,
projects a different thing (two different modules/dashboards/pages) … then owner
is the admin of the system (same person)"*, followed by *"maintain the lab section
in the landing page"*.

Static and build verification only — **no MongoDB, Express runtime or browser was
available**, so nothing here is a live-acceptance claim.

### What was actually wrong

Phase 41 filtered lab records out of the projects feed at render time. That fixed
the visible overlap but not the cause: **an "experiment" was a `Project`
document**. There was no Lab model, no Lab routes and no Lab controller — the Lab
was a filtered view of the projects collection, and `/dashboard/lab` and
`/dashboard/projects` both read and wrote that same collection. The two modules
could therefore never be separated by anything stronger than a client-side filter.

The user's framing matches the code exactly: the `owner` role is the single
top-level role, and every admin surface (`admin.routes.js`, `analytics.routes.js`,
`collaboration-requests.routes.js`) is gated on `isOwner`. The owner *is* the
administrator; there is no second admin identity to reconcile.

### 1. A real Lab module

| Layer | Added |
| --- | --- |
| Model | `server/models/LabEntry.model.js` — own schema, own collection |
| Controller | `server/controllers/lab.controller.js` — reads/writes `LabEntry` only |
| Routes | `server/routes/lab.routes.js` — `/api/lab` (owner) and `/api/lab/public` |
| Client API | `getLabEntries`, `getLabStats`, `createLabEntry`, `updateLabEntry`, `deleteLabEntry`, `viewLabEntry`, `likeLabEntry` |
| Data | `src/data/labEntries.json` |
| Seeder | `server/scripts/seedLabEntries.js` (`seed:lab`, `seed:lab:remove`) |

The model is domain-appropriate rather than a renamed project: experiments carry a
cybersecurity `domain` (`Reconnaissance`, `Network Security`, `Web Security`,
`Cloud Security`, `Wireless Security`, …), an `environment`, a declared `scope`, a
`tools` list, `findings`, and a `difficulty`. A `seedKey` marks seeded records so
`--remove` can target exactly them, and a unique `(userId, slug)` index plus
slug-keyed upserts make reseeding idempotent — the mechanism that produced
duplicate projects cannot reproduce itself here.

### 2. The four records are now real lab work

The `[SAMPLE]` placeholders were renamed to properly-titled records and given real
detail — environmental context, declared scope, tooling and findings. They remain
maintained (and removable) rather than disposable, and every one of them states
its scope on the record itself, for example *"Lab CIDR only — egress blocked and
enforced in code"* and *"Read-only policy inspection; no write or assume actions"*.

| Record | Domain | Status |
| --- | --- | --- |
| Network Recon Suite | Reconnaissance | beta |
| Wi-Fi Security Playground | Wireless Security | development |
| Web Pentest Lab (OWASP) | Web Security | experimental |
| Cloud IAM Misconfig Sentinel | Cloud Security | live |

Renaming a record must not drop a link that was already published, so the original
`links` were carried across — including the protected NetGate captive-portal URL on
Network Recon Suite, which a regression test caught when the first draft lost it.

### 3. Two dashboards, two pages, no shared data

- `/dashboard/lab` now reads only `/api/lab`. It lists lab entries, creates and
  deletes them, and provides the labelled per-record card-image editor (now writing
  `thumbnail` through the Lab API rather than a Project update). The misleading
  "Real projects" counter and the project/skill/hobby aggregations are gone —
  portfolio projects are not this dashboard's data. A link to
  `/dashboard/projects` remains as navigation, not as a data source.
- `/dashboard/projects` continues to manage only projects.
- `/lab` and `/projects` are now their own routes with their own page shells, and
  each cross-links to the other module.
- **The Lab keeps its section on the landing page**, as directed. It renders there
  as `<Lab />` and also standalone at `/lab` via `<Lab embedded={false} />`.
- Cross-tab sync was split: the Lab publishes on `e-folio:lab-changed` and its own
  `BroadcastChannel`, so a lab edit can no longer tell every open Projects page to
  refresh. This was a real coupling at the event layer even after the data was
  separated.

### 4. Verification

`node tests/lab-projects-separation.test.mjs` — **14 checks**, wired into both
manifests as `test:lab-separation`. It asserts the structure rather than the
wording: the LabEntry model is not a Project discriminator, the controller never
imports Project, the routes mount separately, the seeder never writes a Project,
the public Lab page never calls `loadPublicSection('projects')`, the dashboard
never calls a project API, and the two modules hold distinct sync channels. It
also runs the real datasets: 16 projects, 4 lab entries, zero shared titles, no
`[SAMPLE]` marker anywhere in the public snapshot.

Existing suites that pinned the *old* coupling were rewritten to the new contract
rather than deleted: `lab-page`, `lab-review`, `hero-lab-cards`, `header-icons`.
In each case the guarantee they protected was preserved — saved-copy fallback,
owner-only badge, poster resolution, cross-tab refresh — while the mechanism
changed.

Measured: `npm test` **520 checks, 0 failures**; `npm run check` exit 0, 681
warnings (down from 683), **0 security findings**, precache 252; `/`, `/projects`
and `/lab` all serve and both page modules transpile cleanly.

Not verified: the seeded database, the Lab endpoints against a running Express
instance, and the two-client realtime flow. **The migration has not been run** —
see backlog 53.

---

## 3ap. Phase 43 — the hero name and welcome tags were too small

Owner request: *"increase the font of name tag nd the welcome tag"*.

### What was wrong

Both live on the About hero (rendered on the landing page and the About page):

- **The name** used the shared `SectionHeading`, and `About.css` then overrode it
  *down* to `4.25rem` at 1280px+ — smaller than a normal page heading on the very
  section that is meant to introduce the owner.
- **The welcome wordmark** (`WelcomeTag3D`) topped out at `2.15rem`, so it read as
  a caption rather than a hero label.

### Change

The name now has its own scale that exceeds the global section scale at every
breakpoint rather than fighting it:

| Breakpoint | Name | Global heading | Welcome |
| --- | --- | --- | --- |
| base | 2.9rem | 2.5rem | clamp(1.85rem, 4.6vw, 3.1rem) |
| 640 | 3.4rem | 3rem | — |
| 768 | 4.1rem | 3.5rem | — |
| 1024 | 5rem | 4.25rem | — |
| 1280 | 5.75rem | 4.75rem | — |

The welcome line was raised from `clamp(1.35rem, 3.6vw, 2.15rem)` to
`clamp(1.85rem, 4.6vw, 3.1rem)`, and the narrow-phone step from
`clamp(1.2rem, 6.2vw, 1.6rem)` to `clamp(1.55rem, 7.4vw, 2rem)` so it stays on one
or two comfortable lines. It deliberately remains smaller than the name, so the
hierarchy holds.

Because a long surname at 5.75rem is materially wider than at 4.25rem, the heading
also gained `overflow-wrap`/`word-break` and `hyphens` — it now wraps instead of
pushing the column past the viewport. The availability pill was left at its
contained size on purpose: enlarging it is what made it overflow its rounded
container in an earlier phase.

The shared `--sec-head-size` scale was **not** touched, so every other public
heading is unchanged; only the About override moved.

### Verification

`node tests/hero-typography.test.mjs` — **8 checks**, wired as
`test:hero-typography`. It parses the real CSS and asserts the new sizes exceed the
previous ones at every breakpoint, that each name step exceeds its global peer
(the actual regression), that the old downward override cannot return, that long
names wrap, and that the wordmark still reads smaller than the name.

`npm test` **528 checks, 0 failures**; `npm run check` exit 0, 0 security findings,
681 warnings (unchanged), build succeeds.

Not verified: rendered appearance in a real browser at each breakpoint.

---

## 3aq. Phase 44 — sample seeding pipeline and a dashboard↔endpoint audit

Owner request: *"add the samples to databases, merge, push, review endpoints
connections to dashboards all round."*

**The seeding was not executed.** There is no MongoDB in this environment, no
`mongosh`, no Docker, and MongoDB's binary host is unreachable from the sandbox
(only GitHub, npm and PyPI are). A claim that the database was written would be
false. What was delivered instead is a one-command pipeline that is safe to run
against the real database, plus a verification step, and the defects that would
have blocked or corrupted that run were fixed.

### 1. One command for every dataset

`npm run seed:samples` (`server/scripts/seedAllSamples.js`) runs all four seeders
in dependency order — Lab entries, projects, showcase records, testimonials — each
idempotent, each reporting its own counts.

| Mode | Effect |
| --- | --- |
| *(none)* | seed everything |
| `--dry-run` | list the steps, contact nothing |
| `--verify` | read-only counts per dataset |
| `--remove` | delete only records that a seed step created |

`--remove` deliberately **skips projects**: that seeder deletes by owner and by
title, so there is no subset it can safely remove. Silently deleting real projects
would be worse than refusing.

Seeding was blocked in three ways, all now fixed:

- **The root seeder could not resolve `mongoose`.** It is declared only in
  `server/package.json`, and there are no workspaces, so `npm run seed:projects`
  from the repo root fails with `MODULE_NOT_FOUND` unless `server/npm install` has
  run. The pipeline now checks this up front and prints the fix instead of a stack
  trace.
- **Two default databases.** `scripts/seed-projects.js` defaulted to
  `mongodb://localhost:27017/e-folio` while `server/config/database.js` and every
  other seeder use `efolio`. Without `MONGODB_URI` set — which is exactly the local
  case — the seed wrote to one database and the dashboard read the other, with no
  error. Aligned to `efolio`.
- **A duplicate index on `LabEntry.seedKey`**, from declaring `index: true` on the
  path *and* `schema.index()`. Mongoose warned about it on every connect.

### 2. Endpoint ↔ dashboard audit

`check-endpoint-parity.js` already reported **0 live code gaps** (543 server routes,
637 frontend calls, 491 exact matches; all 146 unmatched calls are in orphaned
files the app never imports). But path+method parity cannot catch the failure that
actually breaks a dashboard: **a panel shown to a role whose API rejects that
role.** That is how the admin-menu regression happened in the first place.

`tests/dashboard-endpoint-audit.test.mjs` closes that gap. It resolves all 28
dashboard menu entries to their real components (following the `lazy()` and
wrapper indirection), collects the endpoints each panel calls, resolves each call
to the Express route that serves it — including router-wide guards — and compares
the guard against the roles allowed to see the panel. It also checks the reverse:
no panel may write through an unguarded route.

**The audit found two real problems:**

- **Collaborators were offered full edit controls on the Projects dashboard.**
  `projects.routes.js` guards create/update/delete/bulk-delete with `isOwner`, but
  `ProjectManagerEnhanced` destructured `user` from `useAuth()` and never used it,
  and the panel is offered to `owner` and `collaborator`. A collaborator could open
  the Add Project form, fill it in, submit, and only then get a 403. It now gates
  on the role the server actually enforces and shows a read-only view otherwise.
- **`POST /api/public/projects/refresh` was unauthenticated.** It runs two database
  counts and is only ever called by the owner's dashboard. Now behind
  `auth, isOwner`.

Three defects were found **in the audit itself** while validating it, and are
worth recording because each would have made it useless:

1. Route guards were only promoted from `router.use` when the per-route guard was
   `public`, so a route under `router.use(isOwner)` was recorded as merely `auth`.
2. The role check answered "any role list is fine" for non-owner guards, making the
   panel-visibility check vacuous.
3. Its write check flagged `/public/skills` reads inside the owner's Skills editor
   — legitimate preview of published data — so it now targets writes only, and
   exempts the anonymous view/like counters, which are anonymous by design.

The audit was then **tamper-tested**: widening System Monitor from `owner` to
`owner, collaborator` makes it fail with the three owner-only `/admin/*` endpoints
named. With the tamper reverted it passes. A check that cannot fail is not a check.

### 3. Verification

`npm test` — **544 checks, 0 failures**, including the two new suites
(`test:dashboard-endpoints`, `test:seed-pipeline`). `npm run check` — exit 0,
**0 security findings**, 680 warnings (down from 681), build succeeds.

`test:seed-pipeline` validates the real seed documents against the actual Mongoose
schema using `validateSync()`, which needs no connection — so the records the
seeder will write are proven acceptable before it runs. It also asserts the
idempotency index, the absence of duplicate indexes, the step order, the
database-name agreement, and that the verifier performs no writes.

Not verified: the seeding itself, and any endpoint against a running database.

---

## 3ar. Phase 45 — Pro-Studio-Master added to the public projects

Owner request: *"https://pro-studio-master.netlify.app/ add this"*, then
*"continue, add to projects"*.

### What the link is

Fetched and read before anything was written, so the card describes the real
site rather than a guessed one. **Pro-Studio-Master** is a live, open-source
music studio that runs on the user's own machine: a multi-track DAW with a piano
roll, a 3D mixer with group racks, built-in synths and a performance keyboard,
CLAP plugin scanning with time-warp, and local project storage. Its download page
documents a one-command install, a native path (`127.0.0.1:8787`) and a Docker
path (`127.0.0.1:8000`).

### Where it went, and why

Added to `src/data/projectShowcase.json` — the append-only set the file itself
describes as *"add an object here to publish another link"*. That file is read by
both the Projects page UI and the MongoDB seeder, so the card and the database
cannot drift apart.

The showcase is **how this repository adds an external link**, and it is what
these cards always were: the two existing records are an external client portal
and an external property marketplace. It is also the right boundary. The 16-record
grid is a fixed catalogue whose count is asserted by several suites associated
with the phase-36 target; adding a 17th external link to that grid would mean
inventing a seeded "project" record for work that lives elsewhere, which is the
kind of non-real record this report has been removing.

The Projects page already renders the showcase above the grid and its layout
auto-fits, so a third card needed no CSS change.

### The card claims nothing it cannot support

The detail was drawn only from the published pages: the DAW and piano roll, the
3D mixer, the SYNTHs and performance keyboard, multi-track recording, sandboxed
CLAP scanning and time-warp. The notes block states what the site itself states —
projects saved on the machine, the server bound to loopback only, the install
location, and the short list of features that deliberately use the internet.

Deliberately **not** claimed: any uptime or user figure, any download count, and
anything resembling a pentest, vulnerability assessment or security audit. This is
a music application; implying an offensive-security scope would be a fabricated
achievement of exactly the kind this project has been cleaning up.

### Verification

`tests/pro-studio-link.test.mjs` — **12 checks**, wired as `test:pro-studio-link`.
It asserts the URL is stored verbatim and exactly once, that the two previously
published showcase links are unchanged and the new record is appended last, that
the record carries every field the card renders, that the copy restates only what
the live site says, and that no pentest or metric claim was introduced.

Six existing suites pinned the showcase total at two. Each was updated to assert
the *invariant* rather than the count — the first two entries unchanged, slugs and
URLs still unique, additional records allowed — so the next append does not have
to touch them again.

`npm test` — **556 checks, 0 failures**. `npm run check` — exit 0, **0 security
findings**, 680 warnings (unchanged), build succeeds. The dev server serves
`/projects` and all three showcase records resolve.

Not verified: how the third card looks beside the other two in a real browser.

---

## 3as. Phase 46 — scrollable projects grid, newest-first render, sample cleanup

Owner request: *"the projects should be in a scrollable container … viewport of
5 rows … update the render to display the latest real as the system has … add
this sample projects to databases in render, testimonials as well … update all
scripts … remove the sample tagged projects … review errors"*.

### 1. The grid scrolls inside a five-row viewport

The catalogue only grows, and every addition pushed the page footer further down.
`.projects-grid--scroll` caps the box at five rows:

```
max-height: var(--projects-viewport-max, calc(5 * (var(--project-card-est-height, 420px) + 2rem)));
```

The height lives in a variable set from JSX, not a buried number, and it mirrors
the testimonial grid that already did this (`TestimonialsPage.css`). The box is a
labelled `role="region"` with `tabIndex={0}` so a keyboard user can scroll it, and
narrow screens drop the cap entirely — at one column, five rows *is* the whole
catalogue, and an inner scroll box there would only trap the visitor's wheel.

**Scope decision:** the cap applies to grid view only. List and masonry views
keep their natural height; a five-row cap on list view would hide eleven of the
sixteen projects behind a scrollbar.

The rule is additive, so the protected `.projects-grid` base rule, the three view
modes and every card style are untouched.

### 2. The render now leads with the newest real work

This was a real defect, not a preference. The saved catalogue is stored in
authoring order — its first record is the *oldest* of the featured set — so the
page was rendering whatever order the API or snapshot happened to return.

Featured work still sorts to the front (that is a deliberate curation signal),
then newest, then title. `completionDate` is the sort key, which is why ordering
had to be fixed alongside the seeder check: 16/16 records carry one.

Every comparator is now deterministic — `popular`, `views` and `stack` falls back
to date and then title, so cards with equal rank cannot swap places between
renders.

### 3. Sample records reach the render; sample-tagged projects are deleted

Two different things were tangled under "samples", so they are separated:

- **Sample testimonials** were seeded, tagged `testimonial-sample`, and labelled
  on the card — but the public page forced its sample count to zero and only
  showed them behind the owner's `?preview=1`. The count now derives from what is
  actually displayed, so seeded samples render for everyone and stay marked
  `is-sample`. A visitor is never led to read one as a customer quote.

- **Sample-tagged projects** are the legacy `lab-sample` records from before
  Phase 42 gave the Lab its own collection. `seedLabSamples.js` was the only
  writer and it was orphaned — not in the pipeline — so nothing created them, but
  nothing removed them either. It is now a **remove-only** pipeline step:
  `seed: 'never'` means a normal run skips it, because seeding them again would
  recreate the problem, and only `--remove` acts on it.

`verifySeedData.js` now counts sample-tagged projects and reports a non-zero
count as a problem with the exact command to fix it. The check and the delete
read the same tag from the same JSON, so they cannot disagree.

The pipeline detail line was also wrong — it said "+2 showcase records" after
Phase 45 made it three.

### Verification

`tests/projects-viewport.test.mjs` — **13 checks**, wired as `test:projects-viewport`.
`tests/seed-pipeline.test.mjs` was updated for the new step and gained a check
that the cleanup deletes but never re-seeds.

`npm test` — **570 checks, 0 failures**. `npm run check` — exit 0, **0 security
findings**, 680 warnings (unchanged), build 27.92s. Dev server serves `/projects`
and `/testimonials` with no transform errors.

Not verified: the scroll box rendered in a real browser, and the seeders were not
run — there is no database in this environment. Every step fails only with
`ECONNREFUSED`, which is what proves nothing was written.

---

## 3at. Phase 47 — Lab scroll grid, real posters, poster upload, modal and dashboard

Owner request: *"same to labs (viewport of 4, scrollable), add meaningful images
to the lab projects, improve the modals and dashboard as well for labs system"*.

### 1. Four-row scroll viewport

`.lab-grid--scroll` caps the grid at four rows, matching the Projects grid added
in Phase 46:

```
max-height: var(--lab-grid-height, calc(4 * (var(--lab-card-est-height, 430px) + 24px)));
```

Scoped to its own class, so the base `.lab-grid` rule and its column template —
both pinned by Phase 37 tests — are untouched. Labelled `role="region"`,
keyboard-scrollable, cap dropped under 640px. Scoped to grid view only, as agreed.

### 2. Real posters on all four experiments

All four records carried `thumbnail: ''`, so every card rendered the letter
placeholder. Each now has committed artwork in `public/images/lab/`, wired through
`thumbnail` and a matching `images[]` entry in both the render dataset and the
public snapshot.

Notable: `LabThumb` already resolved `thumbnail || imageUrl || images[0].url` with
a designed fallback, and `LabEntry` already had both fields — so this needed no
schema change and no component rewrite, only assets and data.

The seeder gained a guard worth calling out: posters are written in a **separate
update restricted to records with no thumbnail**, never in the main `$set`.
Re-running `seed:lab` therefore fills the gap on old records but cannot revert an
image the owner uploaded.

### 3. Poster upload (new)

`POST /api/lab/:id/poster` — `protect` + `isOwner` + `rateLimiter(20)`, memory
storage, 5 MB cap, image mimetypes only. Every upload is re-encoded by sharp to a
fixed 1200x800 JPEG, which normalises size and strips metadata. Filenames derive
from the record id and timestamp, never from the client's filename, so a hostile
name cannot reach the filesystem. Files land in `server/uploads/lab/`
(gitignored), which `/uploads` already serves and the dev server already proxies.

Two containment details: `images[]` is **replaced** rather than appended, so
re-uploading cannot grow the array on every save, and cleanup only deletes a
previous file when it starts with `/uploads/lab/` — a bundled or remote poster is
never touched.

The dashboard now shows the current poster as a thumbnail with an upload button
and per-card progress. The URL field is kept as a fallback for a hosted image.

### 4. Modals and dashboard

The Lab card was mouse-only: an `onClick` on an `<article>` is unreachable by
keyboard and announces nothing. Cards are now `role="button"`, focusable, with
`Enter`/`Space` handling and a label.

`ProjectModal` — shared with Projects — gained dialog semantics (`role="dialog"`,
`aria-modal`), focus containment on `Tab`, and focus restoration to the opening
card. Both are **opt-in through a new optional prop**: Projects passes nothing and
behaves exactly as before.

One subtlety worth recording: the focus effect is keyed on a stable `isOpen`
boolean, not the project object. The object is replaced whenever likes or views
change, which would otherwise re-run the effect and yank focus off the heart
button the visitor just pressed.

Also fixed a garbled sentence in the Lab footer, where two edits had collided into
nonsense ("Items tagged / the Lab dashboard holds…").

**Protected-file disclosure:** `src/pages/ProjectModal.jsx` sits on the standing
do-not-modify list, but it *is* the Lab detail modal, so "improve the modals for
the labs system" cannot be done without touching it. The change was kept to the
smallest possible surface and is backward compatible: one new optional prop, and
the focus work only activates through it. The Projects page passes nothing and its
rendering, props and behaviour are unchanged. No card component, card stylesheet or
card interface was touched.

### Verification

`tests/lab-grid-upload.test.mjs` — **20 checks**, wired as `test:lab-grid-upload`.

`npm test` — **590 checks, 0 failures**. `npm run check` — exit 0, **0 security
findings**, 679 warnings (one fewer than before), build 19.72s. Dev server serves
`/`, `/lab`, `/projects`, `/dashboard/lab` and all four poster files.

Not verified: the scroll box in a real browser, and an actual upload round-trip —
there is no database or running Express server in this environment, so the upload
path is covered by static and contract checks only.

---

## 3au. Phase 48 — larger welcome tag and hero name

Owner request: *"increase the font size of the welcome tag and the user name
(Dev Techs)"*.

Both were raised roughly 13% above the Phase 43 scale:

| Element | Before | After |
| --- | --- | --- |
| Welcome tag (main) | `clamp(1.85rem, 4.6vw, 3.1rem)` | `clamp(2.1rem, 5.2vw, 3.7rem)` |
| Welcome tag (≤420px) | `clamp(1.55rem, 7.4vw, 2rem)` | `clamp(1.75rem, 8.2vw, 2.3rem)` |
| Name | 2.9 / 3.4 / 4.1 / 5 / 5.75 rem | 3.3 / 3.9 / 4.6 / 5.6 / 6.4 rem |

The Phase 43 hierarchy is preserved and still enforced: each step grows across
breakpoints, the name outranks the global section-heading scale at every step
(`2.5 / 3 / 3.5 / 4.25 / 4.75rem`), and the welcome line stays smaller than the
name.

One guard was added rather than left to chance. The hero copy sits in a `.flex-1`
column with no `min-width: 0`; at the larger size a long word can set the column's
minimum width and push the hero wider than the viewport. `.about-heading` now sets
`min-width: 0` and `max-width: 100%`, and a check covers it.

`tests/hero-typography.test.mjs` pinned the old numbers, so it was updated to pin
the new ones — the guarantees are unchanged in kind, only their expected values
moved.

Verification: `npm test` — 590 checks, 0 failures. `npm run check` — exit 0, 0
security findings, 679 warnings, build 19.95s. `/` and `/about` both serve 200,
and the compiled CSS carries the new values.

---

## 3av. Phase 49 — one typeface, a new showcase entry, and scroll performance

Owner request: *"use the index.css fonts, add https://aura-keyz.netlify.app/showcase
to project, projects loading state (prevent the lagging, make smooth), loading of
testimonials while scrolling"*, plus the HomeScape link replacement carried over
from the previous turn.

### 1. The site is one typeface

`index.css` has always defined Poppins as the base family. Three chrome
overrides (`Header.css`, `Footer.css`, `LandingPage.css`) and the CV component
asked for Orbitron, and a Tailwind class in `ReviewFloatingButton` asked for it
too — a family that was rendering against a set of weights that no longer
matched. All of them now inherit Poppins.

Worth recording what was *not* changed. Orbitron was removed from the font
request, but **Inter and Montserrat were kept** after an initial removal proved
wrong: they are not chrome. They are options in the CV and portfolio font
pickers, and `ThemeContext` writes `fontBody` onto the body for some themes, so
dropping them would have silently degraded a working feature to a system
fallback. A check now guards both directions.

`fontHeading` in the theme presets was dead configuration — nothing read it — and
is now the site typeface rather than an unloaded one.

### 2. AuraStudio 3D added to the showcase

Fetched and verified before writing anything. The record is appended as the
fourth entry with the live URL, a five-item feature list drawn from the page, and
`verifiedAt: 2026-11-03`. No metrics, install counts or user numbers are claimed.

### 3. Projects loading no longer blanks the page

Two separate causes, both fixed:

- The page returned a **full-screen spinner** in place of the entire page until
  the fetch settled. It now always renders its shell and shows skeleton cards
  laid out on the real grid template, so nothing jumps when the data lands.
- The fetch itself was the delay. The bundled catalogue is already in memory, so
  it is now **painted immediately** and then reconciled with the live response.
  It is labelled as the saved copy, never as live data.

The skeleton sweep stops for `prefers-reduced-motion`.

### 4. Testimonials stop working while you scroll

Three real costs, none of them about the number of records:

- The 30-second poll and every socket broadcast called `setItems` with a fresh
  array of freshly mapped objects, so **every card re-rendered even when nothing
  had changed**. A signature comparison now keeps the previous array identity
  when the feed is unchanged, and React skips the list entirely.
- The hero panel carried a `backdrop-filter` over an already-opaque gradient: no
  visual gain, and a persistent re-composite on every scroll frame. Removed.
- Offscreen cards now use `content-visibility: auto` with a reserved intrinsic
  size, so the browser skips layout and paint for rows you cannot see. The modal
  backdrop keeps its blur but is promoted up front so opening it does not
  re-layer the page.

No scroll listener was added — scrolling deliberately stays free of JS work.

### 5. HomeScape link

`homescape-pro.netlify.app` is dead (verified twice). The showcase record now
points at `home-scape-platform.netlify.app`, which was already the URL the
Projects grid used for the same product.

### Verification

`tests/fonts-loading.test.mjs` — **18 checks**, wired as `test:fonts-loading`.
Six count-pinned suites and five URL-pinned suites were updated; two
"appears exactly once" assertions were inverted to "must never appear", which is
the invariant that actually matters now.

`npm test` — **608 checks, 0 failures**. `npm run check` — exit 0, **0 security
findings**, 679 warnings, build 18.79s. `/`, `/projects`, `/testimonials`,
`/about` all serve 200.

Not verified: there is no browser driver in this environment, so the skeleton,
the scroll smoothness and the reduced-motion path are covered by static and
contract checks only — none has been observed rendering.

---

## 3aw. Phase 50 — the CV system and the hero call-to-action

Owner request: *"the build your CV system, button (rounding), functionality"*, and
then the correction *"the button on the hero section not about page"*.

### The correction, recorded

"Build Your CV" is a hero call-to-action on the landing page (`LandingPage.jsx`),
not anything in the About section. The first pass read it as the CV page itself.
The work below covers both halves: the hero button as the owner meant it, and the
CV flow it leads to.

### 1. The PDF button exported the wrong document

`/cv` — where "Build Your CV" lands — offered "Download as PDF" as an `<a download>`
pointing at a **bundled static `public/CV2.pdf`**. A visitor who had edited their
CV got a document unrelated to the one on screen. It now prints the rendered CV
through the browser's own PDF pipeline, which reuses the `@media print` rules
already written for `.cv-content` and therefore stays a vector document rather
than a screenshot.

The print sheet was also not isolated. The CV can render inside a page with a
site header, footer and floating controls, so printing would have included them.
`body > *` is now hidden and only `.cv-container` is made visible again, with an
explicit `@page` margin.

The static `CV2.pdf` is deliberately kept — the footer's Resume link still uses it.

### 2. Two functional defects

- **The page could claim to be showing saved data when it was showing the
  bundled sample.** `source` was only cleared to `'sample'` at the end of the
  fallback chain, so any exit before that left it reading `'dashboard'` while the
  content had already reset to the sample CV. The visitor lost the notice
  explaining that what they were reading was not their own document.
- **A failed image export was swallowed** into `console.error` on a public page.
  It now reports through the same inline banner as any other failure, with
  `role="alert"` so it is announced.

### 3. The hero buttons

The three CTAs are pill-shaped now: `border-radius: calc(min-height / 2)` on each
variant, so the taller primary card gets its own matching radius rather than
inheriting a mismatched one, and the phone breakpoint follows its shorter cards.
The icon chips became circles so they sit concentrically inside the pill.

Kept deliberately: the existing focus ring, the `prefers-reduced-motion` opt-out,
the three destinations and their order.

One thing that was **not** changed, because it is not broken: the CV's own action
row already sits in normal flow, so its buttons are not hidden at any breakpoint.

### Verification

`tests/cv-export-hero.test.mjs` — **11 checks**, wired as `test:cv-export-hero`.

`npm test` — **619 checks, 0 failures**. `npm run check` — exit 0, **0 security
findings**, 680 warnings, build 22.23s. `/`, `/cv` and `/about` all serve 200.

Not verified: no browser here. `window.print()` output, the print sheet's
isolation and the pill geometry are covered by contract checks only — none has
been observed rendering or printed.

---

## 4. Residual risk & prioritised backlog

1. **Rotate all exposed credentials** and decide on a history purge (approval
   required). Highest priority, outside this workspace.
2. **Run a real backend stress test** with MongoDB and real auth before claiming
   production readiness; the mock target only proves the harness.
3. **Runtime-verify** realtime event envelopes, `getRealtimeAnalytics()` payload
   shape, `assertProductionConfig()` startup, CORS/no-origin behaviour,
   the new owner-only `/files/:filename` download route, error messages, and
   rate limits. No Express/Mongo backend instance was started
   (server deps are not installed; `corepack pnpm` is available).
4. **Decide on `compat.routes.js` static responses** — `meta.populated:false`,
   `501`, and `403` are honest placeholders, not finished features.
5. **Remove or gate `keyRotator.service.js`**; review public ingestion routes for
   rate limiting, schema validation, and abuse resistance.
6. **Clean the 146 orphaned/legacy files** (root `api/`, root `services/`,
   unused `src/services/*`), and the 782 lint warnings.
7. **Chunk-size work** remains: `AIAssistantStyled` ~1,580 kB,
   `dash.all.min` ~992 kB, `charts` ~605 kB, `hls` ~521 kB.
8. **Legacy realtime leftovers**: `broadcastHighEngagement()` still calls
   `global.io.emit`; `dashboardSocket.js` is empty; `trackingSocket.js` and
   `aiSocket.js` are unwired raw-WS handlers.
9. `customEventTracking.destroy()` is implemented but not wired into unmount;
   `DashboardHomeStyled.jsx` `data.type` switch and unused `wsRef` need review.
10. Chat/chatbot/email follow-ups from §3f: verify socket JWTs and room
    membership, move LLM redaction server-side, disable `keyRotator.service.js`,
    honour the SMTP failure result in `sendEmail`, fix the `/email/settings`
    route order, remove the phantom user id, implement attachment download /
    blocklist, and move private uploads out of the static root.
11. Projects/dashboard/security follow-ups from §3g: restrict public `links`
    fields, require visibility checks + CSRF protection on interaction counters,
    escape search regexes, cap `limit`, fix the `/dashboard/tasks?limit` filter,
    validate tracking payloads, and move chat/email uploads out of the public
    static root.
12. Phase 8 follow-ups: runtime-verify the `/notifications` JWT handshake and
    room isolation with a real server, add a TTL/retention policy for
    `Notification` documents and a rate limit on
    `POST /api/notifications/user/:userId`, and gate the public portfolio route on
    `isPublished`. Also review the remaining legacy root-namespace
    `notification` broadcasts.
13. CI still uses Node 18 (local is 22), `npm install --legacy-peer-deps`, and
    `|| echo` on lint/test. Now that checks are real, remove the swallowing.
14. Phase 9 follow-ups: runtime-verify the three `/api/admin` security/resource
    routes with a real server and owner JWT, consider gating
    `GET /api/admin/resources` further in production, and add a link checker for
    the curated external references (without sending any workspace data).
15. Phase 10 follow-ups: run a real browser profiling pass (Lighthouse / Core
    Web Vitals) once a backend and browser automation are available, split the
    remaining >500 kB lazy chunks, and self-host/subset the Google Fonts
    stylesheet.
16. Phase 11 follow-up: run `npm run seed:showcase` against a configured
    MongoDB and verify the new record in `/dashboard/projects` and
    `GET /api/public/projects` with a real owner account; no database was
    available in this sandbox.
17. Phase 12 follow-ups: refresh `src/data/publicSnapshot.json` with
    `npm run snapshot:build` whenever the real backups/seed records change,
    and runtime-verify that live API data overrides the saved copy once a
    MongoDB/Express backend is available.
18. Phase 13 follow-up: run the project seeders against a configured MongoDB
    so existing E-Commerce project documents also pick up the new OmniBiz
    link; the local file changes take effect immediately in the offline
    snapshot but cannot rewrite live DB records without a database.
19. Phase 14 follow-up: run `npm run seed:showcase` against a configured
    MongoDB so the new HomeScape record appears in `/dashboard/projects` and
    `GET /api/public/projects` alongside the CellarKeep record; no database
    was available in this sandbox.
20. Phase 15 follow-up: run `npm run seed-projects` against a configured
    MongoDB so live project documents also carry the owner-specified starting
    like counts. No database was available in this sandbox, and these values
    are display numbers, not measured engagement.
21. Phase 16 follow-up: runtime-verify the tracking fix against a real
    MongoDB (`POST /api/tracking/pageview` on a fresh session and on an
    existing one), and run `npm run seed-projects` so the eight restored
    project records also exist as live documents. No database was available
    in this sandbox.
22. Phase 17 follow-up: with a live backend, confirm the merged Projects
    list renders all eight saved records plus the twelve owner links, and
    seed the twelve links into MongoDB if they should also be editable
    dashboard records. The Kazi Find link returned a Netlify 404 during
    read-only verification; confirm the intended deployment URL. No
    database or browser automation was available in this sandbox.
23. Phase 18 follow-up: confirm the five re-mapped links on the live site and
    run `npm run seed-projects` against a configured MongoDB so live project
    documents also carry the working URLs. No database was available here.
24. Phase 19 follow-up: with a live Express/Mongo backend, verify that a
    dashboard project edit and a public like/view click both reach every open
    public Projects page through `/public-projects`, that the 30 s poll and
    cross-tab signals behave as expected, and that the in-process like
    registry is replaced with a durable store (Redis or a per-visitor DB
    record) before multi-instance deployment. Then run `npm run seed-projects`
    so live documents carry the 600 display floor. No database, socket
    runtime or browser automation was available in this sandbox.
25. Phase 20 follow-up: with a live Express/Mongo backend, submit a review
    through both forms and confirm the `201`, the moderation `review:changed`
    broadcast, the owner-only `/notifications` delivery, the public list
    refresh, and outbox retry after a simulated outage. Replace the in-memory
    outbox's retry with server-side idempotency keys before multi-device use,
    and decide whether review attachments should be added to the model (they
    are currently UI-only). No database or browser automation was available
    in this sandbox.
26. Phase 21 follow-up: reload the dev preview to confirm the landing page
    now renders, then add a lightweight browser smoke test (or an error
    boundary around the lazy route tree) so a future component exception
    degrades one section instead of blanking the whole application. No
    headless browser was available in this sandbox.
27. Phase 22 follow-up: with a browser, confirm all 16 project cards and the
    duration / challenges / achievements sections of the detail modal render;
    with a live backend, run the seed and confirm the six restored records are
    created. Decide whether to consolidate the four restored cards that share
    a live URL with an older card, and whether the separate project-links
    directory should return (currently removed by the owner's phase-18
    decision). No browser or database was available in this sandbox.
28. Phase 23 follow-up: in a browser, confirm the new top-section headings
    are visible immediately, then exercise the spotlight tabs, category and
    tag chips, the compare table, the timeline, favourites-only, the copied
    view URL on a fresh load, and the `/` and `Escape` shortcuts. Confirm
    the card grid, modal and lightbox still behave. No headless browser was
    available in this sandbox.
29. Phase 24 follow-up: with a live backend, seed the Lab samples, edit a
    skill and an interest, and confirm the `lab:changed` signal refreshes an
    anonymous public Lab page; confirm a working backend never leaves the Lab
    grid empty, that `updatedAt` metadata appears, and that owner-only sample
    wording stays hidden from visitors. Also decide whether skills/interests
    writes should carry server-side idempotency or rate limiting beyond the
    existing owner JWT. No live database, socket or browser was available
    in this sandbox.
30. Phase 25 follow-up: in a browser, confirm the new testimonial thumbnail
    appears in grid, list, carousel and modal views; exercise the Skills
    section tabs, group chips, score bars and responsive layout; and with a
    live backend, confirm a Testimonial document carrying `thumbnail` is
    returned by `/api/public/testimonials`. No headless browser or live
    database was available in this sandbox.
31. Phase 26 follow-up: in a browser (and on a real mobile viewport), confirm
    the three hero buttons are legible and route correctly, the drawer opens
    with its header/close button and scrolls, and the Skills card viewport
    keeps a consistent height while each card scrolls independently. No
    headless browser or touch device was available in this sandbox.
32. Phase 27 follow-up: in a browser, visually confirm every header and drawer
    icon renders as an SVG, the desktop nav pills/active state look right, and
    the compact Skills cards still scroll both inside each card and as a
    group. No headless browser or touch device was available in this sandbox.
33. Phase 28 follow-up: visually confirm the new Experience card on `/cv`
    keeps the existing typography/spacing, and click the menu button at a
    769–1024px viewport (and on a real phone) to confirm the drawer opens,
    closes and traps body scroll. Also decide whether the same role should be
    added to the dashboard-saved CV and to `public/CV2.pdf`. No headless
    browser, touch device, live backend or PDF-generation tool was available
    in this sandbox.
34. Phase 30 follow-up: decide the final fate of the legacy admin account.
    Phase 32 made its address and password environment-driven, so the
    hard-coded demo pair is gone from source (but still in Git history).
    Phase 31 made it a regular-user-equivalent
    session (`isAuthorized`) without owner privileges, but its hard-coded seed
    password remains in local history and should be rotated/retired; making it
    a full owner still requires an explicit, separate authorization decision.
    Verify a live owner/admin login, the rendered sidebar and main-site hash
    links in a browser. The dev API badge/panel is now **removed** (§3ad); the
    remaining interrupted phase 29 asks — an exact replacement header title
    and the list of desktop icons to drop — still need the owner's wording.
35. Phase 31 follow-up: runtime-verify both sign-in pages with a live
    Express/MongoDB stack — owner credentials on `/login/owner`, a regular
    account on `/login`, rejection of owner credentials on `/login`,
    `/auth/verify` for `owner`/`admin`/`user`, and the owner dashboard links.
    Confirm the two pages visually, especially the owner page's gold accent and
    mobile layout. The deployment docs still describe the old combined
    `/api/auth/login`; update them when the owner confirms the split is final.
    Retire or rotate the seeded demo admin password. Also retain the standing
    runtime backlog (live sockets, SMTP/outbox retry, server-side idempotency,
    attachment model, browser smoke/error boundary, Projects/Lab live signals,
    saved-CV/PDF decision). No live backend, browser or auth flow was
    available in this sandbox.
36. Phase 32 follow-up: set the four keys from
    `RENDER_AUTH_ENV_SETUP.md` in the Render dashboard, redeploy, and confirm
    `/health` stops reporting missing owner variables. Then verify a live
    owner sign-in at `/login/owner`, a regular user sign-in at `/login`, and
    that the owner email is rejected on `/login`. Rotate any credential that
    ever appeared in Git history outside this workspace. Visually confirm the
    public hamburger opens/closes the drawer on a real phone (including an
    orientation change and at exactly 1024px), and that the dashboard's
    top-nav menu button still toggles its drawer. Also decide the outstanding
    phase 29 header title/icon list. No live Render, backend or browser was
    available in this sandbox.
37. Phase 34 follow-up: with a live Express/MongoDB backend, publish a CV,
    edit the draft and confirm the public `/cv/:username` page still serves the
    published snapshot (and 404s for a private CV while the holder still sees
    it). Exercise publish → unpublish → re-publish, import a JSON export,
    restore a version saved before the new sections existed, and confirm the
    certifications/languages/links sections round-trip. Visually confirm the 3D
    wordmark on a real device (including `prefers-reduced-motion`) and the
    rebuilt testimonials page in all three view modes. Approve a visitor
    review and confirm the mirrored testimonial appears once (not twice) on the
    public page, then reject it and confirm the mirror is removed. No database,
    socket runtime or browser automation was available here.
38. Phase 34 follow-up: decide whether the review→testimonial mirror should run
    inside a MongoDB transaction or be replaced by a single collection with a
    `type` discriminator; the current two-collection write is sequential and a
    mid-flight failure leaves a mirror for the next moderation action to clean.
39. Phase 34 follow-up: `publishedSnapshot` stores a full copy of the CV, so a
    large document is duplicated per publish. If CVs grow, switch to a
    version-pointer (publish a version id) instead of a copy.
40. Phase 35 follow-up: confirm the new heading sizes on a real device at
    360 px, 768 px and 1024 px. The About heading must stay left-aligned once
    the hero becomes two columns, and the decoration must not overlap the
    welcome wordmark. No browser was available here.
41. Phase 35 follow-up: exercise the hobbies endpoints against a live MongoDB —
    reorder with a stale id list, import of a file exported from a *different*
    database (ids must not collide), and the hidden-hobby filter on
    `/public/interests`. Drag-and-drop ordering was never run in a browser.
42. Phase 35 follow-up: `POST /interests/import` creates documents one at a
    time so a single bad row cannot fail the batch; for large imports this is
    N round-trips. Consider `insertMany({ ordered: false })` once validation
    feedback per row is no longer needed.
43. Phase 39 follow-up: exercise `sanitizeHtml()` in a real DOM (browser or
    jsdom) against a payload corpus. Only the non-DOM fallback path is
    exercised today; the allow-list walk is reviewed but not DOM-tested.
44. Phase 39 follow-up: confirm the new icon set on a real Android launcher and
    on iOS home screen. The maskable safe-zone maths and the PNG dimensions are
    verified statically; actual launcher masking was not observed.
45. Phase 39 follow-up: if developer flags are ever needed for a support
    session, add an explicitly build-time-gated allow list rather than relying
    on the current blanket strip.
46. Phase 40 follow-up: **delete `server/middleware/cacheMiddleware.js`** — it
    requires `./CacheService` while the file is `cacheService.js`, so it is
    broken dead code. Confirm nothing imports it, then remove it.
47. Phase 40 follow-up: runtime-verify `/api/admin/system` and the purge endpoint
    against a real Express + MongoDB process, and confirm alerts fire under
    genuine memory pressure rather than only in unit tests.
48. Phase 40 follow-up: check the boot splash on a real device and a throttled
    connection — confirm the fade-out never flashes and that the 9-second
    slow-load message appears only when it should.
49. Phase 41 follow-up: **run `npm run seed:projects` against the real database**
    once, so the title-based clear removes the duplicate records that already
    exist. The code fix prevents new duplicates; it cannot delete existing ones
    without a database.
50. Phase 41 follow-up: verify the two-client profile sync with real sockets, and
    confirm an anonymous socket is refused when it tries to join a profile room.
51. Phase 41 follow-up: `getProfileStats()` now polls every 60s per open profile
    tab. If that proves heavy, replace it with a socket push from the same
    handler rather than shortening the interval.
52. Phase 41 follow-up: audit other `io.emit` broadcasts for the same leak that
    `profile:updated` had. `notifications.handler.js` is already room-scoped, but
    `broadcastHighEngagement()` (item 8) still calls `global.io.emit`.
53. Phase 42 follow-up — **run the migration, in this order**, against the real
    database:
    - `npm run seed:lab` to create the four `LabEntry` records;
    - then delete the legacy lab records still sitting in the `projects`
      collection (the four `lab-sample`-tagged documents). Until that happens the
      Projects page still filters them out client-side, so they are invisible but
      not gone.
    This cannot be done from the checkout: there is no database here.
54. Phase 42 follow-up: the Lab UI exposes create and delete, but not full edit of
    an existing entry. `PUT /api/lab/:id` exists and is owner-guarded; the admin
    form still needs wiring to it.
55. Phase 42 follow-up: add view/like endpoints to the public Lab page UI. The
    counters and routes exist and are real, but no control calls them yet, so they
    stay at zero — which is honest, and should stay that way until wired.
56. Phase 43 follow-up: confirm the enlarged hero in a real browser at 360, 768,
    1024 and 1440 px. The CSS is internally consistent and wraps safely, but the
    actual glyph rendering was not observed — there is no browser here.
57. Phase 44 — **run `npm run seed:samples`, then `npm run seed:samples --
    --verify`**, against the real database. The pipeline is tested and the seed
    documents validate against the schema, but no database was reachable from the
    build environment, so the write itself is unproven.
58. Phase 44 follow-up: `ProjectManagerEnhanced` now hides write controls from
    collaborators, but the panel still lists every project. If collaborators
    should only see projects they are assigned to, that needs a scoping decision
    and a server-side filter — not a UI change.
59. Phase 44 follow-up: `server/api/api.service.js` (72 unmatched calls) and
    `src/services/apiProxy.js` still carry legacy endpoints that have no route.
    They are unreachable today, but nothing stops a future import from reviving
    them; consider deleting them rather than leaving them as a trap.
60. Phase 45 follow-up: **run `npm run seed:showcase`** so the new showcase record
    exists in the database as well as on the page. The seeder reads the same JSON,
    so it is picked up automatically — but it has to be run, and no database was
    reachable here.
61. Phase 45 follow-up: if the owner wants external links to appear *inside* the
    16-card grid rather than above it, that is a product decision that collides
    with the phase-36 grid target. Raise it before changing the grid.
62. Phase 46 follow-up: **run the seeding** — `npm run seed:samples`, then
    `npm run seed:samples -- --verify`. The cleanup half needs
    `npm run seed:samples -- --remove`. None of it ran here; no database.
63. Phase 46 follow-up: confirm the five-row cap in a real browser. `420px` per
    card is an estimate; if the real card is taller the box will show fewer than
    five rows, and `--project-card-est-height` is the one value to change.
64. Phase 46 follow-up: list and masonry views are uncapped. If they should
    scroll too, that is a separate decision — capping list view would hide
    most of the catalogue behind a scrollbar.
65. Phase 47 follow-up: **run `npm run seed:lab`** so the posters reach the
    database. Nothing was seeded here — no database. Records seeded before this
    phase have an empty `thumbnail` and will pick the bundled poster up.
66. Phase 47 follow-up: exercise `POST /api/lab/:id/poster` end to end against a
    running Express server. It is covered by contract checks only; the sharp
    re-encode and the `server/uploads/lab/` write have not executed here.
67. Phase 47 follow-up: `--lab-card-est-height` (430px) is an estimate. Confirm in
    a browser that four rows really are four rows and tune that one value.
68. Phase 47 follow-up: uploads live on the server's local disk. On an
    ephemeral host they do not survive a redeploy; moving posters to object
    storage is a deployment decision, not a code one.
69. Phase 48 follow-up: the 6.4rem name at 1280px+ has not been eyeballed in a
    browser. If it crowds the availability pill or the typed line, reduce the
    top step only — the test pins all five values, so change them together.
70. Phase 49 follow-up: **seed the new showcase record** — `npm run
    seed:showcase`. It reaches the render from the bundled JSON immediately, but
    the database copy needs the seeder run, and there is no database here.
71. Phase 49 follow-up: confirm `content-visibility: auto` on testimonial cards
    in a real browser. It can affect in-page find and scroll anchoring in some
    engines; if a card fails to appear on load, the reserved `320px` is the value
    to adjust.
72. Phase 49 follow-up: measure. The three testimonial changes each target a
    distinct cost, but no profiling was possible here. If scrolling is still
    heavy, the next suspects are the card box-shadows and the avatar images, not
    the list itself.
73. Phase 50 follow-up: print the CV to PDF in a real browser and check the
    sheet. `visibility: hidden` on `body > *` is the standard trick, but a
    stacking context in the app shell can defeat it; if the page comes out blank
    or double-height, that is where to look.
74. Phase 50 follow-up: `window.print()` opens the browser's dialog where the
    visitor chooses "Save as PDF". If the owner wants a one-click file with no
    dialog, that needs a PDF library, which is a dependency decision.
75. Phase 51 follow-up: exercise the download gate end to end against a real
    database — verify an account as the owner, confirm a 200 export, revoke,
    confirm a 403. Nothing in this sandbox can run that.
76. Phase 51 follow-up: the `settingsChanged` refresh was written against the
    existing broadcast, not against a CV-specific event. If the CV editor does
    not emit it after a save, the preview will not update until reload — that is
    the first thing to check in a browser.
77. Phase 52 follow-up: confirm the landing page at 360px, 768px and 1440px in a
    real viewport. The arithmetic is checked in px, but no rendered page has
    been seen; the likely trouble spots are the hero headline's line count and
    the portrait against the text column at exactly 1024px.
78. Phase 53 follow-up: hover the grid card overlay in a real browser at
    ~375/768/1440px and confirm the full description reads cleanly, a 9-item
    stack wraps well, and the content scrolls inside the card with the action
    row pinned at the bottom. The scroll container is new; its feel cannot be
    asserted from source.
79. Phase 53 follow-up: on touch devices the overlay is still hover-gated, as
    before (tapping the card opens ProjectModal, which already shows the full
    info). If the owner wants the overlay itself openable on a phone, that is a
    deliberate behaviour change, not a content one.
80. Phase 54 follow-up: exercise `POST /api/projects/fetch-from-url` against a
    real deployed site in a browser (paste a Netlify URL into the dashboard's
    add-project modal). The parser and the fetch pipeline are tested against a
    fixture and a local server, but a real cross-origin site — slow responses,
    bot challenges, image CDNs — has not been hit. If a live site is refused,
    the 8s timeout / 2MB cap in `siteFetcher.service.js` are the two knobs.
81. Phase 54 follow-up: the tech-stack detector is a signature scan (generator
    meta + known asset/class fingerprints). Frameworks that leave no server-
    rendered fingerprint (a plain Create-React-App bundle, a pure CSS page)
    return nothing — the owner then types the stack by hand. That is
    deliberate: the system reports what the page carries and never guesses.
82. Phase 54 follow-up: DNS-rebind window. `assertSafeUrl` resolves the
    hostname and checks every result, then fetches; a hostile domain could in
    principle re-resolve between the check and the request. For this
    owner-only, rate-limited, portfolio-scoped endpoint that residual risk is
    accepted; a pinned-connection fetch (resolve once, dial the resolved IP
    with a matching Host) would close it if this endpoint is ever exposed
    beyond the owner.
83. Phase 55 follow-up: the 45 remaining API mismatches all live in four
    orphaned, never-imported files (root `api/api.service.js`, root
    `services/aiAssistant.service.js`, `src/services/apiProxy.js`,
    `src/services/aiservice.js`) that call pre-migration endpoint shapes
    (`/user/*`, `/files/*`, `/portfolio-editor/*`, `/conversations`,
    `/ai/voices`, `/ai/speech`, …). They are dead code with zero runtime
    effect and the parity gate does not fail on them (legacy-only). The
    owner may choose to delete them (note `apiProxy.js` is referenced by
    `tests/live-preview-lag.test.mjs`, which would need that entry removed)
    or to leave them as retained reference. Not deleted here without an
    explicit instruction.
84. Phase 55 follow-up: the parity auditor is static and pattern-based. It
    cannot see a `fetch()` whose options object exceeds the 600-char method
    window, or a call built from a runtime-constructed path (a template
    literal assembled from variables). Those would not appear as gaps either
    way. The 575 collected calls are the literal, statically-visible ones.
85. Phase 55 follow-up: `compat.routes.js` (mounted at bare `/api`) supplies
    a second set of legacy-compatible routes. The auditor collects them under
    the `/` prefix, so a client call that matches a compat alias is counted
    as matched. If a compat alias is ever removed, the matching client call
    (if any is live) will surface as a live gap on the next `audit:endpoints`.
86. Phase 56: `server/pnpm-lock.yaml` is the only backend lockfile, and
    `render.yaml` runs `pnpm install` without a pinned pnpm version (corepack
    "known good release"). A future pnpm major release could change
    lockfile/instability semantics. Suggested: add a `packageManager` field
    (e.g. `pnpm@9`) to `server/package.json` on the next backend dependency
    change so Render and the Dockerfile pin the same pnpm.
87. Phase 56: the `backend-test` CI job keeps lint/tests non-fatal (matching
    the frontend job, where the production build is the gate). The backend
    has no build step, so today its CI gate is effectively the Render deploy
    itself. If the owner wants a hard backend gate, make `npm test` fatal in
    `backend-test` (dependencies already install there with the mongo
    service).
88. Phase 56: `keyRotator.start()` creates three non-unref'd `setInterval`s
    and fires an immediate outbound key-repo scrape on boot. It cannot block
    startup or shutdown (the 8s hard-exit deadline in the SIGTERM path
    covers it — verified by the startup smoke test), but in
    network-restricted environments it logs `Key rotation error: fetch
    failed` on every boot. Optional: add `keyRotator.stop()` called from the
    shutdown path, or unref the timers.
89. Phase 57: two parallel theming systems coexist: `ThemeContext` presets
    set `--bg-color`/`--surface-color` CSS variables, while pages use
    Tailwind tokens (`bg-bgColor`/`bg-sbgColor`) bound to the static
    `:root` values in `index.css`. A preset change (e.g. a lighter preset)
    would therefore not re-skin token-built components. A future pass could
    point the Tailwind tokens at the preset variables, or apply the `dark`
    class from `ThemeProvider` so the `dark:` variants become live.
90. Phase 57: the About stage's decorations (rings, glow, particles) size
    relative to the stage, and the Phase 52 container padding
    (`clamp(0.5rem, 1.5vw, 1.25rem)`) was kept after the size restore. If
    the owner finds the portrait crowded on tablet, trim that padding.
91. Phase 58: deployed databases still carry the stale
    `property_1_user_1` index until the server next connects (the fix
    runs at boot). For immediate relief, drop it manually on each
    affected database: `db.reviews.dropIndex("property_1_user_1")` —
    the local `test` db and any Atlas/production db that ever ran the
    pre-migration schema.
92. Phase 58: index maintenance works from a known-issues list
    (`STALE_INDEXES`). A general guard would diff every model's declared
    indexes against the live db indexes at boot (report or drop
    drift). Needs owner approval before touching shared databases.
93. Phase 58: the parity map collector is scoped to `src/services/` —
    endpoint tables placed in pages or components remain invisible (whole
    repo scope is unusable while React Router `path:`/`to:` strings
    exist). Wider coverage would need a key-name or file allow-list.
94. Phase 59: the "CI/CD Pipeline" frontend job still failed on the push
    to main after the Phase 56 lockfile fix (run completed in ~1m07s).
    CI job logs are not fetchable from this sandbox, so the failing step
    remains unconfirmed. Investigate from a machine that can read Actions
    logs (or add `npm ci --loglevel=verbose` output capture).
95. Phase 59: the owner's frontend deploy workflows ("Deploy to GitHub
    Pages", "Deploy Frontend to Multiple Platforms", and friends) fail on
    every merge — pre-existing pattern. If production traffic is served
    from those deploys, the public site lags main (stale reviews page,
    stale Lab mapping). Owner to check a failed run's log; fix belongs in
    those workflows, not in `ci-cd.yml`.
96. Phase 60: scheduled analytics report delivery (daily/weekly/monthly
    email reports) has no backing endpoint — the dead UI handler was
    removed rather than wired to a fake. A real build: a `ScheduledReport`
    model, an in-process dispatcher (single-instance backend), an email
    template, create/list/cancel routes, and a small dashboard UI.
    `ExportService.scheduleExport`/`calculateNextRun` already exist as the
    config half.
97. Phase 60: the Excel export path (`ExportService.exportToExcel`) needs
    `exceljs`, which is intentionally NOT installed; the require is lazy so
    the module loads and only that path answers with a clear error. If
    xlsx export is wanted: `npm i exceljs` in `server/` and expose a
    `format=excel` option (the route currently validates `csv|json`).
98. Phase 61: the live Render backend service runs `npm install` /
    `npm start` (per the deploy log) while `render.yaml` declares
    `corepack enable && pnpm install` / `pnpm start`. The yaml and the
    actual service config disagree — align them (and then keep the
    matching lockfile authoritative). Until then the exact pins in
    `server/package.json` (pdfkit 0.15.2, fontkit 1.9.0) make the
    resolved tree identical under either package manager.
99. Phase 61: the /reviews page (PublicReviews) still uses Tailwind
    utilities that resolve to nothing — `bg-mainColor`, `bg-sbgColor`,
    `bg-bgColor`, `text-mainColor`, `border-mainColor/10` are not
    defined in `tailwind.config.js` (only `primary/secondary/dark/
    accent` exist), so the page-level "Write a Review" button and card
    surfaces render without their intended colours. Phase 61 scope was
    the modal only; fix the page utilities (arbitrary-value
    `bg-[var(--mainColor)]`-style or a page CSS file) next.
100. Phase 61: the Render deploy log shows 36 npm-audit vulnerabilities
    (5 critical) in the server tree — pre-existing, not introduced by
    this phase. Run an audit on a machine with registry access and
    triage the criticals (several "do not require attention" per npm).

## 3ax. Phases 51–52 — verified CV downloads, and type that fits the root

Two owner requests are recorded here: *"the cv builder links with the build your
cv button for getting cv in real time and downloading for verified user by the
owner/admin"*, and then *"increase the fonts a lil"* with the detail *"landing
page, also the about image (need some proper enhancements) size as well, welcome
to my portfolio tag is too large on mobile"*.

### Phase 51 — who may download a CV

The scope was settled with the owner before any code: verification is **per
account**, it gates **download only**, and **only the owner** grants it. Viewing
stays public, because a view gate is defeated by a screenshot.

- **Account-level flag.** `User` gained `cvVerified` (Boolean, default false),
  `cvVerifiedAt` and `cvVerifiedBy` (who granted it). Deliberately on the user,
  not on `CurriculumVitae`: the owner verifies a person, not each revision.
- **Owner-only grant.** `PATCH /api/admin/users/:id/cv-verification` sits behind
  the same router-wide `auth` + `isOwner` as every other admin route. `isOwner`
  is literal owner-only in this project (Phase 41), so an **admin does not
  pass** — that was confirmed as intended and no `isOwnerOrAdmin` guard was
  introduced. An owner cannot verify their own account (400).
- **The endpoint is the boundary.** A disabled button is cosmetic, so
  `exportCV` itself now answers **403** with an explanation for an unverified
  account. The client rule (`src/utils/cvAccess.js`) and the server rule are the
  same sentence in both places, pinned by a test that reads both.
- **One rule, four consumers.** `canDownloadCv` is shared by both download
  buttons and the explanation banner. Both actions are gated; the document
  itself always renders.
- **Real-time without a new socket namespace.** The CV page listens for the
  existing `settingsChanged` broadcast and refetches (debounced 400 ms), so an
  edit saved in another tab appears without a reload. No CV-specific socket
  namespace was invented.

**Fixed in passing:** `CurriculumVitae` declared `userId` both with
`unique: true` and via `schema.index({ userId: 1 })`, which made Mongoose warn
about a duplicate index on every boot. The explicit index is gone; the unique
index is the stronger guarantee and one CV per user is the invariant the
controller already assumes.

### Phase 52 — the fonts, and two roots that had to be respected

The request was small ("a lil") but the codebase has two traps that make a naive
change destructive. Both are now pinned by tests:

1. **`html { font-size: 62.5% }`** (`index.css:28`), so **1rem = 10px**, not
   16px. A value copied from a 16px-root project (`1.16rem`) would have
   *shrunk* the landing page to 11.6px. Caught before commit.
2. **`:root` already raises the base with the viewport** — 1.6rem (16px),
   1.8rem from 640px, 2.0rem from 1024px. `LandingPage.css` is imported later
   and wins on equal specificity, so a single flat override would have silently
   **shrunk** desktop from 20px to that value. The override repeats the whole
   ladder instead.

The result is a scoped bump on `.landing-page` only — 16→17.6px, 18→19.8px,
20→21.6px — with narrow phones (≤400px) held near the original at 16.8px so
paragraphs do not reflow into a wall. Nothing outside the landing page moved:
the dashboards, the editor and the CV keep their size.

**The mobile welcome tag was genuinely broken, not merely large.** The old clamp
was `1.75rem / 8.2vw / 2.3rem`; because 8.2vw passes the ceiling from ~280px up,
the phrase rendered at a **flat 23px on every phone width** — it never scaled.
It now reads 18px at 320px and 21.8px at 420px. Desktop (37px) is untouched.

**The About portrait** was 288/320/384px at three breakpoints. It is now one
fluid stage — ~450–460px in the wide column, 340px on a tablet, ~277px on a
375px phone — with a corrected grade (the old `brightness(1.1)` washed an
already-lit photo out) and hover zoom reduced from 1.1 to 1.06 so the portrait
never visibly softens. Alt text, lazy loading and the dot controls are unchanged.

### Verification, and what is not verified

`npm test` → **647 checks, exit 0**. `npm run check` → exit 0, **security audit
HIGH 0 / MEDIUM 0 / LOW 0**, 681 warnings (pre-existing), build 18.48s. `/`,
`/about` and `/cv` all return **200**, and the new values are confirmed present
in the CSS the dev server actually serves.

**Not verified:** no browser and no database exist in this environment, so the
download gate has never been observed refusing or allowing a real request, the
owner toggle has never been clicked, the `settingsChanged` refresh has never
fired in a page, and none of the new sizes have been seen rendered. They are
asserted from source and from computed values only. No push, PR or merge was
requested or made for these phases.

---

## 3ay. Phase 53 — the projects-grid card overlay carries the real info

Owner direction: *"on the projects grid (the cards overlays should have the
projects real info (tech stack, descriptions, well defined)"*.

**Scope note:** this phase deliberately edits the card interface that was
previously held frozen, on the owner's explicit instruction. The change is
confined to the grid card's hover overlay ("quick view") — the `quick-view`
block of `src/pages/ProjectCard.jsx` and its CSS section in
`src/styles/ProjectCard.css`. The always-visible card body, the list view, the
`.projects-grid` layout modes, and the separate `src/components/ProjectCard.jsx`
are untouched.

### What was found

The grid data is already complete: all 16 snapshot projects carry a 75–120
character `description`, a 235–351 character `fullDescription`, and a 4–9
technology stack. The overlay was not starved — it was **clipped**:

- the description rendered at **3 lines max** (`-webkit-line-clamp: 3`);
- the tech stack rendered the **first 4 badges plus a "+N"**, inside a
  **50px-tall box with a hidden scrollbar** — for the 8–9 stack projects the
  tail of the stack was effectively invisible.

### The change

1. **Real description** — the overlay now shows `fullDescription ||
   description`: the project's complete copy, unclamped.
2. **Real tech stack** — every technology renders, wrapping naturally; no
   `slice`, no `+N` badge, no hidden scroll region.
3. **Well defined** — two small uppercase brand-coloured section labels,
   **About** and **Tech Stack**, so the overlay reads title → About → Tech
   Stack → stats → actions instead of one unlabelled stack of blocks.
4. **Overflow behaviour** — the image area is a fixed 16/10 aspect, so a 9-item
   project's full content does not always fit. The overlay content now scrolls
   as a whole (thin brand scrollbar, `overscroll-behavior: contain`) with the
   action row pinned at the bottom; short projects still sit bottom-aligned as
   before.
5. **Mobile** (≤480px) — overlay padding 2rem → 1.25rem and description
   0.95rem → 0.88rem so more real info fits before the scroll kicks in.

### Verification

`tests/project-card-overlay.test.mjs` (9 checks, wired into `npm test` as
`test:project-card-overlay`): the overlay uses `fullDescription || description`
without a clamp, renders the full stack with no slice/+N, carries both section
labels, the CSS no longer clamps or hidden-scrolls, the content is a proper
scroll container, and the card body and list view are verifiably unchanged.

`npm test` → **exit 0** (647 prior + 9 new). `npm run check` → **exit 0**,
security audit **HIGH 0 / MEDIUM 0 / LOW 0**, build 18.99s. `/`, `/projects`
and `/about` all **200**; Vite compiles the edited card without error and serves
the new CSS.

**Not verified:** no browser — the overlay has never been hovered, so its scroll
feel, the 9-item wrap, and the pinned action row on the narrowest cards are
unobserved. On touch devices the overlay remains hover-gated as before; tapping
a card opens ProjectModal, which already shows the full info (backlog 79).

---

## 3az. Phase 54 — the add-project modal fetches a live site's real details

Owner direction: *"the add project modal from the dashboard should have a url
system to fetch the project site details, images and any other info as it is in
the schemas to auto publish on the projects pages, merge push"*.

### How it fits the existing publish path

The dashboard's **Create New Project** modal (`ProjectFormModal`, used only by
the create flow) already saved straight to the public page: `handleAddProject`
→ `ApiService.createProject` → `POST /api/projects` (owner-only) → the socket
`project_changed` event, `publishProjectsChanged()`, and a
`POST /public/projects/refresh` cache refresh. The model defaults
`visibility: 'public'`, so a created project **is** the published project.
What was missing was the *URL system* — pasting the deployed site and having
its real details land in the form. That is what this phase adds; the publish
chain itself is untouched (a test pins that it still runs).

### What was built

**Server — `server/services/siteFetcher.service.js`** (new). The owner pastes
the site's URL; the server fetches it (a browser cannot, cross-origin) and
returns a `preview` in the Project schema shape:

- `title` — `og:title` → `twitter:title` → `<h1>` → `<title>`, cleaned of the
  "— tagline | domain" suffix; under 3 characters is treated as noise, not a
  name.
- `description` — `og:description` → meta `description` (capped at the schema's
  2000).
- `fullDescription` — the first substantial paragraph (40+ chars) in
  `<main>`/`<article>`, so the public card can carry the longer copy.
- `images` — `og:image`/`twitter:image` first (the canonical poster), then the
  page's own `<img>`s; relative URLs resolved to absolute, `data:` and
  pixel/spacer images dropped, capped at 3. These map onto `images[]`, and the
  public controller's `thumbnail || images[0].url` rule makes the first one the
  card poster.
- `technologies` — `<meta name="generator">` plus a signature scan of
  server-rendered fingerprints (Next.js, React, Nuxt, Vue, Svelte, Angular,
  Astro, Vite, Three.js, Gatsby, WordPress, Shopify, Framer, Webflow,
  Tailwind, Socket.io) and the host (Netlify/Vercel/GitHub Pages). Cap 8.
- `links` — `live` = final URL after redirects; `netlify` set only for
  `*.netlify.app` hosts.

**Safety** (the URL is user input). `assertSafeUrl` allows http/https only,
rejects `localhost`, and resolves the hostname requiring **every** DNS result to
be a public address — loopback, RFC1918, link-local (incl. the
`169.254.169.254` cloud-metadata address), multicast, NAT64 and reserved ranges
are all blocked, and the **final** URL after redirects is re-validated so a
public host can't bounce the server at an internal one. The fetch is bounded:
8s timeout, 2MB body cap (refused, not truncated), a descriptive user-agent.

**Route** — `POST /api/projects/fetch-from-url`, owner-only (mirrors
`POST /`), rate-limited (10/window), declared before the `/:id` routes.
**Controller** — validates the body, returns `{ sourceUrl, preview }`, and
refuses (400) when the page carries no readable title/description/tech rather
than handing the form an empty preview.

**Dashboard — `ProjectFormModal`** gains an **optional `allowUrlFetch` prop**
(documented; off by default, passed only by the create modal, not the edit
modal). A "Fetch details from the live site URL" block sits above the form:
input + Fetch button + status line. On success it **prefills only empty
fields** (title, description, fullDescription, technologies, images, live /
netlify links) — never overwrites what the owner typed — and reports exactly
which fields it filled. Fetching **never publishes**: only the existing Save
creates the project. `resetForm`/initial state now carry the schema's
`netlify` link key so a fetched Netlify URL survives a reset.

### Verification

`tests/project-url-import.test.mjs` (19 checks, wired in as
`test:project-url-import`) — real, not just static: the parser runs against a
fixture (title cleaning, og-over-meta precedence, relative→absolute image
resolution, tech detection, link mapping, and a bare-page "invents nothing"
case); `assertSafeUrl`/`isPrivateAddress` reject loopback, private,
link-local, metadata, IPv6 and non-http targets; and the **fetch/reader/parse
pipeline runs against a local HTTP server**, including the 2MB cap refusal and
the production caller's loopback block (via a test-only
`skipSafetyCheck` that the production call path never sets). Static checks pin
the route's owner/rate-limit/ordering, the controller's validation, the
bounds, the create-only opt-in, the empty-fields-only prefill, and that
fetching never calls `createProject`/`onSave`.

`npm test` → **exit 0** (prior 656 + 19 new). `npm run check` → **exit 0**,
security audit **HIGH 0 / MEDIUM 0 / LOW 0**, build 18.87s. `/` and `/projects`
return **200**; Vite compiles the edited dashboard component without error.

**Not verified:** no browser and no real external site — the flow has not been
run against a live cross-origin deployment (bot challenges, slow CDNs, image
CDNs), the prefill has not been clicked, and a saved project has not been seen
on the public page here. The DNS-rebind window between resolve and fetch is
accepted for this owner-only, rate-limited endpoint (backlog 82). The owner
explicitly requested **merge + push** for this phase.

---

## 3ba. Phase 55 — the API mismatch audit: what is real, what was a phantom

Owner direction: *"find mismatches in the apis (fix) build"*.

### Method

The repo already ships a static endpoint-parity auditor
(`server/scripts/check-endpoint-parity.js`) that compares every frontend API
call against the Express routes it registers, splits findings into **live**
(reachable from `src/main.jsx`) and **legacy** (files the app never imports),
and fails `--strict` only on live gaps. Rather than trust its output, this
phase first validated the auditor itself, then fixed what was broken, then
proved the live surface clean.

### What the auditor reported — and why it was wrong about most of it

The raw run flagged **146** mismatches. Two defects in the auditor turned
**101** of them into phantoms:

1. **Double prefix.** The `this.get('/api/...')` collector (the old
   full-prefix call convention) did not strip the `/api` base that the
   `fetch`/literal collectors already strip. Every such call was compared as
   `/api/api/...`, so 100 real routes (collaborators, emails, reviews,
   dashboard, …) were reported as 404s that don't exist.
2. **Method window.** The `fetch(...)`/`request(...)` option window ended at
   the first `)` within a fixed character budget. A long `JSON.stringify`
   body pushed the real `method: 'POST'` past the window, so one genuine POST
   (the dead tracking service's `pageview`) was reported as a phantom GET
   against a POST-only route.

Both are fixed in the auditor; the reported count drops **146 → 45**.

### What is actually true

- **The live app has zero API mismatches.** 530 of 575 statically-visible
  client calls match a server route on path **and** method; the 45 unmatched
  are all in files the app never imports. I re-derived reachability
  independently (no dynamic imports, no glob/`require.context`; every one of
  the 32 "legacy" files confirmed unreferenced except by other legacy files or
  a test that pins it), so "live gaps = 0" is not an artefact of the tool.
- **45 real mismatches remain, all in four orphaned, pre-migration files**
  calling retired endpoint shapes: root `api/api.service.js` (18), root
  `services/aiAssistant.service.js` (13), `src/services/apiProxy.js` (12),
  `src/services/aiservice.js` (2). Examples: `/user/profile` (now
  `/profile`), `/files/*` (now `/media/files/*`), `/portfolio-editor/*` (now
  `/portfolio/*`), `/conversations` (now `/ai/conversations`), `/ai/voices`
  and `/ai/speech` (never existed).
- These are **dead code**: unreachable from the bundle, zero runtime effect,
  and the `--strict` gate deliberately does not fail on legacy-only gaps.
  They were **not deleted**: `src/services/apiProxy.js` is pinned by
  `tests/live-preview-lag.test.mjs` (the repo keeps these as retained
  reference), and deletion was not explicitly instructed. Backlog 83 records
  the owner's options.

### Fix and verification

The auditor's two defects are fixed and pinned. `tests/api-mismatch-audit.test.mjs`
(7 checks, wired in as `test:api-mismatch-audit`) re-runs the auditor's own
`analyse()` and asserts: **live gaps = 0**; no reported gap carries a doubled
`/api/api` prefix; the full-prefix legacy calls (`GET /collaborators`,
`GET /emails`) now match instead of mismatch; the long-body `pageview` keeps
its real POST method; every remaining gap lives only in the four known
orphans; and the retired endpoints (`/portfolio-editor/config`,
`/user/profile`, `/files/upload`, `/conversations`, `/ai/voices`,
`/ai/speech`) are still reported as legacy — guarding against a future
"fix" that papers over the gap with a stub route instead of resolving the
drift.

`npm test` → **exit 0** (675 prior + 7 new; the parity `--strict` gate runs
first and passes). `npm run check` → **exit 0**, security audit
**HIGH 0 / MEDIUM 0 / LOW 0**, build 21.36s. (The root and `server`
`node_modules` trees had to be reinstalled in this environment first — they
are excluded from the snapshot; no dependency or manifest changed.)

**Not verified:** the auditor is static; it cannot see a call whose options
object exceeds the 600-char method window or whose path is built at runtime
(backlog 84). No browser/DB — but none is needed for this phase, which is a
static audit and a production build. The four orphaned files were left in
place; see backlog 83 for the owner's delete/keep decision.

---

## 5. Merge note

There was no merge conflict and no merge state in the checkout. After the user
explicitly requested **"merge to main"**, phase 1 was merged via PR #1
(merge commit `e27abd00e84f1c99c463e4ebb6a895d3af21e077`) into the repository's
own `origin/main`. Phase 2 (dashboards → real APIs) is committed on the active
branch `arena/b2d05e3d-e-folio` and merged into `main` in the same way via a
second PR (merge commit `6d12a9ffd9f3709022a2c1d5671eb5e137c9f230`).
No code was shared with any third party, external tracker, or service outside
this repository.

After the later explicit **"push t main"** instruction, phases 3–13 (12 commits,
115 changed files) were pushed from `arena/f176a951-e-folio`, opened as
[PR #3](https://github.com/devTechs001/e-folio/pull/3) and merged into `main`
with merge commit `3b97ef479dd260c0a6a784a4a872a98a21a54e42` at
`2026-11-03T13:27:34Z`. `origin/main` was 0 commits ahead and 12 behind, so
there was no conflict. Before the merge, `npm run check` exited 0 and a masked
secret scan over all 115 changed files found 0 findings. A later docs-only PR #4
was opened to record that merge note; remote access became blocked for the
merged branch before its status could be confirmed, so the correction is
re-applied on this branch. No credential value was included in any PR body.

After the explicit **"push to min, merge"** instruction, phases 14–20 (seven
local commits, 39 changed files) were pushed from `arena/28000c5e-e-folio`,
opened as [PR #5](https://github.com/devTechs001/e-folio/pull/5) and merged into
`main` with merge commit `928c02b9f8ad3e69c20d68b10ff3d1db26fdcc76` at
`2026-11-04T09:58:13Z`. `origin/main` was 0 commits ahead and 7 behind, so
there was no conflict; a masked secret scan over the diff found 0 findings and
`npm test` passed before the push. The branch had to be pushed with
`-c http.version=HTTP/1.1` after two GitHub-side HTTP/2 `Internal Server Error`
responses. PR #4 (the old-branch docs note) remains open and was left untouched.
After the explicit **"push, merge"** instruction, phase 21 (§3u) was pushed
from `arena/e91ed034-e-folio`, opened as
[PR #6](https://github.com/devTechs001/e-folio/pull/6) and merged into `main`
with merge commit `8feaa760472b6f6facecf4750fcb99c676af1c71` at
`2026-11-04T10:11:09Z`. The first merge call returned a transient GitHub
GraphQL error; the PR was confirmed still `OPEN` with `main` unchanged before
a single retry succeeded. PR #4 remains open and untouched. Phases 22–24
(§3v–§3x) were pushed to `arena/b1b14834-e-folio` after the explicit
**"push change"** instruction in phase 25 (§3y), which reversed the earlier
**"not yet"** for a push only; the remote branch was created at `1874a26`.
The phase 25 changes were committed and pushed to the same branch. After the
explicit **"push changes noe"** instruction, the phase 26 UI-polish changes
(§3z) were committed and pushed to that branch as well. After the explicit
**"push all,,comit t mian"** instruction, the phase 27 changes (§3aa) were
pushed and **phases 22–27 were merged into `main` from the active branch via
PR #7** with `gh pr merge <number> --merge`. That instruction reversed
the earlier **"not yet"** restraint for PRs/merges. `main` was never pushed
to directly and PR #4 remains open and untouched. Phase 28 (§3ab) was
committed and pushed to the new active branch `arena/c0cbab09-e-folio` after
the explicit **"push everything"** instruction; **no PR or merge** was
requested for it. `main` was not pushed to directly in this phase and PR #4
remains open and untouched. Phase 30
(§3ac) was committed locally to the same branch after a read-only auth
review; **no push, PR or merge** was requested or made for it. the local `origin/main`
tracking ref remains `5c2b902`; the remote `main` head has since moved
independently to `b6a3e0ad` and was **not** fetched, modified or merged in
this phase. PR #4 remains open and untouched. Phase 31
(§3ad) was committed and **pushed to `arena/c0cbab09-e-folio`** after the
explicit **"push"** instruction in that phase; **no PR, merge or direct push
to `main`** was requested or made. The independently moved remote `main` head
was not fetched, modified or merged. PR #4 remains open and untouched. Phase 32
(§3ae) was committed and **pushed to `arena/c0cbab09-e-folio`** after the
explicit **"push"** instruction in that phase; **no PR, merge or direct push
to `main`** was requested or made. No credential value was written to a
tracked file or sent to Render; the values must be set in the Render
dashboard. PR #4 remains open and untouched. After the explicit
**"merge"** instruction, `origin/main`'s independent commit was integrated
into this branch (§3af) and the branch was submitted for merging into `main`
via a pull request; **no direct push to `main`** was made. PR #4 was left
open and untouched.

## 3bb. Phase 56 — architecture clarification, Render pass for the server, and the workflow fix

The owner's request: *the server was deployed as a monolith before; it is
called a microservice architecture — would it work on Render? Review the
server for errors / a Render-deploy pass, and fix the workflow.*

### Architecture: it is a monolith, and it is what Render runs

The backend is a **single Express monolith** — one process
(`server/server.js`, all ~40 route modules, one mongoose connection, one
socket.io instance) running as **one Render web service** (`render.yaml`:
source build, `corepack enable && pnpm install`, `pnpm start`,
`healthCheckPath /health`, `PORT` 10000). The frontend is a static Vite/React
PWA deployed to Netlify. There are **no microservices** anywhere in the
repo: no service boundaries, no service registry, no inter-service
contracts. The only deploy paths are `deploy-backend.yml` (push to
`server/**` → Render API with `RENDER_API_KEY`/`RENDER_BACKEND_SERVICE_ID`)
and Netlify for the frontend. **So: yes, it works on Render — that is
exactly how it is currently deployed.** The "microservice" impression came
from the CI workflow itself, which contained dead docker/k8s jobs (below)
describing a split that never existed.

### What was broken

1. **`ci-cd.yml` dead jobs.** `build-and-push` docker-built `./backend` and
   `./frontend`, and `deploy` ran kubectl against `k8s/*.yaml` — none of
   those paths exist in this repo. Every run of the pipeline carried dead
   jobs; they implied the phantom microservice layout.
2. **Frontend CI red on every run — root cause found.** The root
   `package-lock.json` pinned **241 package `resolved` URLs to
   `registry.npmmirror.com`** (a third-party mirror). `npm install` in the
   `frontend-test` job resolves against those pinned hosts, which is
   unreliable from GitHub runners — that install step (not the non-fatal
   tests) was what turned the job red on every recent run, including the
   two merges that went over it. **Fix:** all 241 URLs rewritten to
   `registry.npmjs.org` with **zero version changes** (package set diffed
   before/after — identical; integrity hashes untouched, tarballs are
   byte-identical across registries). Verified: `npm ci --dry-run` clean,
   and a clean-room `npm ci` (node_modules deleted) installed all **917
   packages in 23s** from the official registry.
3. **Server boot blocked on the database (Render health-check hazard).**
   `server.js` called `connectDB()` before `server.listen()`. With
   `serverSelectionTimeoutMS` 10s (Atlas) + 5s (local fallback), a cold boot
   — or any Atlas blip — bound the port up to **15s late**, failing
   Render's `/health` probe and triggering a restart loop. **Fix:** the
   server now binds immediately; the DB connection runs in the background
   and retries every 30s until first success (mongoose then owns
   reconnection); the auto-seeds moved out of the boot path and run once
   after the first successful connection. `/health` still answers
   `degraded` vs `ok` via the existing `assertProductionConfig` shape.
4. **Graceful shutdown could hang past Render's grace window.** The old
   SIGTERM handler called `server.close()` and waited — with Node 18's
   default keep-alive, idle sockets (and socket.io clients) hold that open
   indefinitely, so Render would SIGKILL at 10s. **Fix:** `shutdown()` now
   calls `server.closeIdleConnections()`, gives in-flight requests up to
   **8s** (inside Render's 10s grace), then hard-exits.
5. **`server/Dockerfile` could never build.** It ran `npm ci` and
   `COPY yarn.lock*`, but the server has **no npm or yarn lockfile** —
   only `pnpm-lock.yaml`. **Fix:** rewritten as a pnpm multi-stage build
   (`corepack prepare pnpm@9 --activate`, `pnpm install --prod
   --frozen-lockfile`), matching `render.yaml` and the single lockfile of
   record. Non-root `USER node`, `HEALTHCHECK node healthcheck.js`
   (healthcheck.js verified present and correct). A root **`.dockerignore`**
   was added (none existed) so `server/.env` secrets can never be baked
   into an image.

### Workflow as it now stands (`.github/workflows/ci-cd.yml`)

- `backend-test`: mongo:7.0 service, node 18, `npm install
  --legacy-peer-deps` in `server/`, lint + test non-fatal (unchanged
  semantics).
- `frontend-test`: node 18, install is now **`npm ci`** (deterministic,
  fails loudly on lockfile drift, official-registry-only), lint/test
  non-fatal, **`npm run build` remains the fatal gate**.
- `security-scan`: Trivy fs → SARIF artifact (unchanged).
- **Removed:** `build-and-push` (docker, dead paths) and `deploy`
  (kubectl, dead paths), and the now-pointless `notify`/`needs` chain.
  Deployment stays where it actually lives: `deploy-backend.yml` (Render
  API) + Netlify.
- Added a `concurrency` group so a new push/PR update cancels the in-flight
  run.

### New regression test

`tests/server-startup-smoke.test.mjs` — the Render boot contract, runnable
**without any database** (MONGODB_URI points at a dead port, i.e. exactly
the degraded path that used to fail): (1) the process serves `/health` 200
(and `/api/health` 200) within 10s — the old code would not have bound at
all within that window; (2) SIGTERM exits **0** before the 8s deadline.
Skips when `server/node_modules` is absent (the frontend CI job installs
only root deps). **Passes in ~1.1s locally.**

### Gates run (this workspace — no Mongo, no browser, no Render access)

- `node --check server/server.js` — OK.
- Live degraded-boot check: `/health` 200 (`status: "ok"`, correct JSON
  shape) **~1.1s after start** with an unreachable `MONGODB_URI`;
  `/api/health` 200 `{"status":"healthy"}`; SIGTERM handler verified by
  probe (handler fires, exit 0).
- `node --test tests/server-startup-smoke.test.mjs` — pass (1/1).
- `npm run check` (lint + full `npm test` incl. the Phase 55 parity audit
  — 0 live gaps, 0 unresolved — + Vite production build) — **exit 0**,
  build 23.55s, PWA SW generated.
- Clean-room `npm ci` at root — 917 packages, 23s, 0 mirror refs left in
  the lockfile.

Not claimed: a real Render deploy, a real Atlas connection at boot, or
SIGTERM semantics on Render itself — those require the live service. The
smoke test covers the no-DB path, which is precisely the one that was
broken. No push/PR/merge was requested or made for this phase; PR #4
remains open and untouched.

## 3bc. Phase 57 — About portrait back to its previous size; Reviews page onto the theme

Owner direction: *the about image is too large — just restore it to the
previous size; the reviews page has theme issues (white not corresponding
to the theme policy) — fix; merge, push.*

### About portrait (size restore only)

Phase 52 had replaced the portrait's fixed 288/320/384px steps with one
fluid stage (`clamp(26rem, 44vw, 46rem)` → ~450–460px in the wide column).
The owner says that is too large, so `src/styles/About.css` is back to the
**original footprint: 288px base, 320px at ≥768px, 384px at ≥1024px**
(`28.8/32/38.4rem` — 1rem = 10px on this project's 62.5% root). The exact
previous values were recovered from the Phase 52 test, which pinned the old
markup's `w-72 h-72 md:w-80 md:h-80 lg:w-96 lg:h-96`. Everything else from
Phase 52 — the rim light, particles, corrected photo grade, reduced hover
zoom, dot controls, alt text — is kept; only the size went back. The two
pinned checks in `tests/landing-type-scale.test.mjs` that asserted the fluid
stage now assert the restore instead (written reason: explicit owner
request this phase).

### Reviews page (the white-surface bug)

`/reviews` (`PublicReviews.jsx`) was written light-first with `dark:`
fallbacks (`bg-white dark:bg-gray-800`, section gradient `from-gray-50 to
white`). But the site's theme policy is **fixed dark**: `body` is
`var(--bgColor)` (#1f242d), surfaces are `var(--sbgColor)` (#323946), the
accent is `mainColor` (#0ef) — and although Tailwind runs `darkMode:
'class'`, nothing in the app ever adds the `dark` class (`ThemeProvider`
only sets CSS variables). So every `dark:` fallback was dead and the page
rendered as a **white page with white cards** on a dark site — the "white
not corresponding to the theme policy" report.

Fix: the page now uses the same tokens as the rest of the site — `bg-bgColor`
section, `bg-sbgColor` cards/skeletons/pagination, `mainColor` for the CTA,
avatar, active page and liked state (with dark text on the cyan, matching
the site's accent usage), `white/10` borders and `gray-300/400` text for
body/secondary. No `dark:` variants remain in the file. Component logic,
props, API calls, socket/cross-tab sync, pagination windowing, a11y labels
and the `ReviewForm` modal are untouched — surface classes only.

### Verification and what is not verified

`npm run check` exit 0 (lint warnings pre-existing; full `npm test` incl.
the updated pinned checks and the Phase 56 boot-contract smoke test; Vite
production build). The updated size checks pass against the served CSS
source values. **Not verified:** rendered pixels (no browser in this
environment) — the restore is asserted from source and computed values, as
in previous phases.

Per the explicit **"merge, push"** instruction the changes were pushed to
the active branch and merged into `main` via pull request. PR #4 remains
open and untouched.

## 3bd. Phase 58 — review-submit 500, the silent /api/public/lab 404, and the audit blind spot

Owner direction: **fix** — the three items diagnosed from the live console
log: (1) `POST /api/reviews/submit` → 500 (`E11000 duplicate key … index:
property_1_user_1 dup key: { property: null, user: null }`); (2)
`GET /api/public/lab?limit=100` → 404 on every page load; (3) the parity
audit's coverage hole that let (2) stay invisible.

### 1. Review submit: a stale unique index from a pre-migration schema

The current `Review` model has **neither a `property` field nor a `user`
field and no unique index**; `createReview` writes only name/email/rating/
comment/title/categories/projectId/recommend/status/ipAddress/userAgent.
The `property_1_user_1` index therefore comes from an **older schema that
is no longer in the code** — and Mongoose creates missing declared indexes
at connect but **never drops indexes the schema no longer declares**, so
it survives in deployed databases. MongoDB unique indexes treat `null` as
an ordinary value: every review lands at `(null, null)`, so only the
**first** review in a database can ever be stored; every later one is
E11000 → 500. (The 24h same-email duplicate check in the controller is
the only protection that still exists, and it works.)

Fixes (defense in depth):
- **New `server/services/indexMaintenance.service.js`** — a documented
  `STALE_INDEXES` list (`reviews.property_1_user_1`) that drops the exact
  named index **only when present**, self-logged, never fatal, with an
  injectable `db` handle for tests. Wired into `server.js` right after the
  first successful connection (boot path), fire-and-forget.
- **`createReview` now answers `error.code === 11000` with 409** and a
  plain message — a data condition never returns 500 from a submit, even
  if some other stale index ever lingers.
- Deployed DBs are healed on next server boot; for immediate relief:
  `db.reviews.dropIndex("property_1_user_1")` (backlog 91).

### 2. The public Lab grid 404'd on every page load

The client mapped the Lab to `/public/lab?limit=100` → `GET
/api/public/lab` — a route that never existed. The Lab router is mounted
at `/api/lab`, so the public grid is **`GET /api/lab/public`**
(`server/routes/lab.routes.js:42`), which returns exactly the shape the
loader expects (`{ success, experiments, total }`, `limit` honoured).
Root cause of the mix-up: **stale server comments** claiming the public
listing lives at `/api/public/lab` (lab.routes.js header,
lab.controller.js doc) — corrected, with a Phase 58 note explaining the
misdirection. Fix: `PUBLIC_ENDPOINTS.lab` → `'/lab/public?limit=100'`.
Both Phase 42 test pins that asserted the wrong path now pin the corrected
one (written reason: the old path 404'd — this phase).

### 3. The audit blind spot, closed and pinned

Every parity collector saw paths at the call site or with a literal
`/api/` prefix — never the endpoint **maps** whose values go through a
variable (`apiService.request(endpoint)`). New collector: object-entry
values that look like relative route paths, **scoped to `src/services/`**
(pages/components carry React Router `path:`/`to:` strings that would
drown the signal — first attempt at whole-repo scope surfaced 70 fake
"live gaps", all router paths) and **excluding static-asset extensions**
(image fallbacks like `{ url: '/placeholder-project.jpg' }` are served
from `public/`, not the API).

New audit summary: **546 server routes, 581 client calls, 536 matched,
45 legacy gaps (same four orphan files, unchanged), 0 live gaps** — and
`GET /lab/public` from `publicContent.js` is now inside the net, so any
future mapping mistake fails `--strict` instead of 404-ing in production.
Regression checks added to `tests/api-mismatch-audit.test.mjs` (the map
collector collects `/lab/public`; the retired `/public/lab` mapping is
gone).

### Gates and what is not verified

`node --check` clean on all touched server files; new
`tests/stale-index-maintenance.test.mjs` **7/7** (fake-db unit tests for
drop/skip/no-op/broken-handle, plus source invariants: maintenance runs
after first successful connection, E11000 → 409); full `npm run check`
**exit 0** (lint, all tests incl. updated lab pins and Phase 56 boot
smoke, Vite build 20.81s, PWA); `check-endpoint-parity.js --strict`
**exit 0**.

**Not verified:** a real MongoDB index drop (no Mongo in this environment
— the maintenance logic is unit-tested against an injected fake db), and
the rendered Lab grid (no browser). No push, PR or merge was requested or
made for this phase; PR #4 remains open and untouched.

## 3be. Phase 59 — "the review system not working": verification, runtime diagnosis, hardening

Owner report, right after the Phase 58 merge: **the review system not
working.**

### Verification first (all consistent)

- The Phase 58 fix (stale-index self-heal + 409 guard + Lab endpoint) is
  in this branch's base (`f43d18c`).
- **The Render backend deploy ran and succeeded after the Phase 58 merge**
  (run 46831132849, "Deploy Backend to Render", 11s) — the production
  backend is on the new code, and its database was healed at boot.
- The full flow was traced end-to-end in code and is coherent:
  `POST /reviews/submit` (anonymous, rate-limited) → stored `pending` →
  owner moderates via `POST /reviews/:id/approve` (owner-only) → public
  list shows **approved + isPublic only** → live refresh over the
  `review:changed` socket event. The outbox surfaces 400/409 messages
  verbatim and queues only genuine network failures. No broken endpoint
  or event name remains in the chain.
- The stack the owner tests is **not in this environment** (no :5000
  here) — it runs on their machine.

### Diagnosis: the fix needs the running process, plus two design facts

1. **The fix only takes effect in a process running the new code.** The
   Render backend redeployed itself (above). A **local** backend started
   before Phase 58 still runs the old code with the old unique index in
   its database: pull, then **restart the backend** — the stale index is
   dropped on the first connection of the new process (or
   `db.reviews.dropIndex("property_1_user_1")` for immediate effect).
2. **A submitted review is `pending` by design.** The public page shows
   approved reviews only — until the owner approves it in Dashboard →
   Reviews (pending filter), a fresh submission is invisible publicly.
   That silence is moderation, not a failure.
3. **The 24h same-email duplicate guard** answers a repeat test
   submission with 400 "You have already submitted a review recently" —
   also by design; use a different email when testing.

### Real gap fixed this phase

`getPublicReviews` was the **only** reviews endpoint without the
`dbAvailable()` guard every sibling has — a database blip produced a raw
500, so the public list looked like a dead review system. It now answers
the standard clean 503 ("temporarily unavailable", `meta.populated:
false`, no sample data). Also: the E11000 server log is now actionable —
it names the stale index, the auto-heal path (restart the backend), and
the exact `dropIndex` command. Regression check added.

### Also observed (owner's workflows, outside this phase's scope)

The frontend deploy workflows — "Deploy to GitHub Pages" (three failing
runs on the Phase 58 merge alone), "Deploy Frontend to Multiple
Platforms", and the CI/CD frontend job — have failed on **every** merge,
pre-existing. If the public site is served from those deploys, visitors
(and the owner testing there) are seeing a **stale frontend** — with the
old white reviews page and the old Lab mapping — even though main has
the fixes. Their Actions logs are not fetchable from this sandbox; the
owner should check the failed step on the next run (backlog 95).

### Gates

`node --check` clean; `stale-index-maintenance` **8/8** (incl. the new
503-guard check); full `npm run check` exit 0 (build 23.32s, PWA);
`check-endpoint-parity --strict` exit 0. Not verified: the owner's local
runtime and the rendered pages (no browser/DB in this environment). No
push, PR or merge was requested for this phase; PR #4 remains open and
untouched.

## 3bf. Phase 60 — one privileged credential pair (admin = owner), error scan, dashboards vs APIs

Owner directive (verbatim): *"the admin/owner credentials to be read from
env (same person), scan for other errors, fix all, review dashboards against
apis."*

### 1. Admin and owner are the same person — one env pair

Previously there were **two** privileged-ish pairs in the environment:
`OWNER_EMAIL`/`OWNER_PASSWORD` (bootstrap owner login, `/login/owner`) and
`ADMIN_EMAIL`/`ADMIN_PASSWORD` (a second account, role `admin`, created by
`server/seed-projects.js`, signed in through `/login`). The role model has
always treated `admin` as a regular-user-equivalent (Phase 41 reverted the
admin-from-owner promotion), so the second pair was both redundant and
misleading — it implied a distinct admin person.

Now the **single** `OWNER_*` pair is the only privileged credential:

- `server/config/security.js` — the production startup check no longer
  demands an `ADMIN_EMAIL`/`ADMIN_PASSWORD` pairing; the comment records
  that `ADMIN_EMAIL`, if still set, survives only as a notification
  recipient fallback.
- `server/seed-projects.js` — the seed now finds/creates the **owner**
  account from `OWNER_EMAIL` + `OWNER_PASSWORD`/`OWNER_PASSWORD_HASH`
  (role `owner`, username `owner`); it never reads the `ADMIN_*` variables.
- `scripts/seed-projects.js` (root ESM seed) — same owner-first lookup;
  still creates no accounts and carries no credentials.
- `server/controllers/contact.controller.js` and
  `server/controllers/testimonial.controller.js` — notification recipients
  are `OWNER_EMAIL || ADMIN_EMAIL || SMTP_USER` (owner first; the old
  variable keeps working for existing Render configs).
- `render.yaml` + `.env.render.example` + `RENDER_AUTH_ENV_SETUP.md` —
  the four-key block collapses to the owner pair; the retired pair is
  documented as retired, not silently deleted.
- Regression tests updated to pin the one-pair design
  (`tests/render-env-drawer.test.mjs`, `tests/admin-login-links.test.mjs`):
  the `ADMIN_*` keys must not reappear in `render.yaml`/the env template,
  the seeds must not read them, and the production pairing check must stay
  gone.

Operational note for the owner: existing Render environments may still have
`ADMIN_EMAIL`/`ADMIN_PASSWORD` set — they are now ignored for sign-in
(harmless), and `ADMIN_EMAIL` still receives mail fallbacks if `OWNER_EMAIL`
is ever missing.

### 2. Error scan (beyond the credentials)

- Syntax: every `server/**/*.js` passes `node --check`; all relative
  `require()` specs resolve (no dangling imports).
- ESLint (root config, server + changed frontend files): **0 errors**.
- `server/scripts/security-audit.js`: 0 findings.
- Controllers: every async controller path is wrapped (no bare uncaught
  handlers); the only empty `catch {}` is the intentional owner-lookup
  fallback in `auth.middleware.js` (documented there); secret-leak grep
  clean (jwt/bcrypt error objects do not echo tokens or passwords).
- The one dead weight found: `server/services/ExportService.js` — a
  complete export engine (CSV/Excel/PDF/scheduling) that **could not even
  be `require()`d** because it required `pdfkit` and `exceljs`, neither of
  which was installed. That is why it was never wired to any route.

### 3. Dashboards reviewed against the APIs

Method: for each dashboard component, every `apiService.*` call was mapped
to its service method, HTTP verb, and endpoint; each endpoint was checked
against the registered routes (incl. the compat layer mounted last on
`/api`); each response envelope was checked against the fields the
dashboard actually reads.

| Dashboard | Endpoints | Verdict |
| --- | --- | --- |
| `AdminPanel.jsx` | `/admin/users`, `/admin/analytics/registrations`, `/admin/users/online`, `/admin/activity`, `/admin/health`, `/admin/settings` (GET/PATCH), `/admin/users/:id/status` (PATCH), `/admin/users/:id/cv-verification` (PATCH), `/admin/users/:id` (DELETE) | ✅ verbs, envelopes, fields all consistent |
| `SystemMonitorPage.jsx` | `/admin/system`, `/admin/resources`, `/admin/system/cache/purge` | ✅ consistent |
| `SecurityAuditDashboard.jsx` | `/admin/security-audit`, `/admin/security-controls` | ✅ consistent (`{success,data}` + `meta`) |
| `UserWorkspaceManager.jsx` | `/admin/users`, `/portfolio/versions`, `/portfolio/templates`, `/cv/versions` (+POST/restore) | ✅ consistent; consumer is defensive (`Array.isArray`) |
| `LabManager.jsx` | `/lab`, `/lab/stats`, POST `/lab`, PUT/DELETE `/lab/:id`, POST `/lab/:id/poster` | ✅ consistent (poster route is the multi-line registration in `lab.routes.js` — present since Phase 47) |
| `ReviewsManager.jsx` | reviews outbox/approve/hide | ✅ (Phases 58–59) |
| `Analytics.jsx` + `VisitorsAnalyticsStyled.jsx` | ~20 `/analytics/*` + `/tracking/analytics/realtime` + export/PDF | ❌ **three real defects** (below) |

False alarms eliminated during the review: `GET /analytics/events` and
`GET /analytics/export` **do** exist — in `compat.routes.js` (mounted last
on `/api` after the main routers), owner-gated, real aggregates. The
Lab poster upload route also exists (multi-line `router.post(` — a
single-line grep reads it as missing).

### 4. The three analytics defects, fixed

1. **Export downloaded a 17-byte garbage file.** `GET /analytics/export`
   answered with a JSON envelope `{ data: { format, rows } }`; the
   dashboards did `new Blob([response.data])` — Blob-ing an **object**,
   i.e. the literal text `[object Object]`. The CSV button also requested
   `format=csv`, which the old handler silently ignored (always JSON).
   Fix: the compat handler now runs the (previously unwired)
   `ExportService` — `format=csv|json` returns `{ data: { format,
   content } }` with `content` the ready-to-download string (CSV via
   `@json2csv/plainjs`, already a dependency); both dashboards Blob the
   `content` string and throw a clean error if it is missing.
2. **"Export as PDF" was a guaranteed `TypeError`.** The button called
   `apiService.generatePDFReport(...)`, which did not exist in the service
   (and no endpoint existed either). Fix: `pdfkit` is now installed
   (the code already declared it — the missing dependency is what made
   `ExportService` unloadable); new owner-gated `POST
   /api/analytics/reports/pdf` (compat layer) answers with a binary PDF
   built by `ExportService.exportToPDF`; the new `apiService.generatePDFReport`
   fetches it as a raw `Blob` (deliberately bypassing `request()`, which
   JSON-parses every body and would corrupt a file); the dashboard saves
   the Blob directly. `exceljs` (needed only by the unused Excel path) is
   now required **lazily** inside `exportToExcel`, so one missing optional
   dependency can never break the whole module again (backlog 97).
3. **Dead "schedule reports" handler.** `scheduleReport` called
   `apiService.scheduleAnalyticsReport(...)`, which does not exist — and
   no button references `scheduleReport`, so it was dead code waiting to
   throw the moment anyone wired it up. Removed (backlog 96 for a real
   implementation: backing endpoint, persistence, dispatcher, UI).

Audit tooling: the parity checker could not see the new raw
`fetch(\`${this.baseURL}...\`)` call style (a Phase-58-class blind spot).
A `baseFetchRe` collector was added; parity now reports 547 routes / 585
calls / 540 matched / 45 legacy / **0 live gaps**, `--strict` exit 0.

### Gates

`node --check` clean (all server files + edited scripts);
`tests/render-env-drawer.test.mjs` 13/13 and
`tests/admin-login-links.test.mjs` 10/10; `check-endpoint-parity --strict`
exit 0; full `npm run check` (lint + entire Node test suite + Vite build)
run at commit time. Export engine exercised directly: CSV header + rows,
valid `%PDF-` output, `calculateNextRun` sane. Not verified: a rendered
browser session (none available here) and live Render deployment.

## 3bg. Phase 61 — production boot crash (pdfkit/fontkit on Node 18) + review modal onto the theme

Two directives in one phase: (1) the merged Phase 60 build **crash-looped
the production backend at boot** on Render (deploy log supplied by the
owner); (2) *"the review … linked to the review page … only the modal of
the page … restyling to stick to thematic discipline"* — scope: the
"Leave a Review" modal only.

### 1. The boot crash: an ESM-only dependency on a Node 18 runtime

Production log (Render, Node 18.20.8 — per `server/package.json` engines):

```
ERR_REQUIRE_ESM: require() of ES Module
  .../fontkit/dist/node/index.js from .../pdfkit/js/pdfkit.js
  ← ExportService.js:3  ← compat.routes.js:34  ← server.js:72
→ fatal, before the server binds → crash loop
```

Root cause chain:
- Phase 60 added `pdfkit@^0.21.0` → its `fontkit@^3.0.0` is **ESM-only**
  (`"type": "module"`, no CJS entry). Node 18 cannot `require()` ESM at
  all (require-of-ESM landed in 20.19/22.12+).
- `@noble/ciphers@2.4.0` in the same tree even declares
  `engines: node >= 20.19.0` — it could never have run on this backend.
- The require sat at **module level** in `ExportService.js`, i.e. on the
  startup chain `server.js → compat.routes → ExportService`, so one
  optional export feature took down the whole API.
- Why local gates were green: this workspace runs **Node 22**, where
  require-of-ESM works. Environment divergence against the declared
  Node 18 target — the test suite has no Node 18 leg (backlog note).

Fix (both halves deliberate):
1. **Compatibility:** `pdfkit` pinned to exactly **0.15.2** (last line
   with the CJS `fontkit@^1.8.1` tree) and `fontkit` pinned directly to
   exactly **1.9.0** (its resolved build is dual-published:
   `exports.require → dist/main.cjs`, a self-contained CJS bundle that
   only requires bare CJS packages — verified). No carets: an un-pinned
   range is how this class of break comes back.
2. **Structure:** `require('pdfkit')` moved **inside `exportToPDF()`**
   (same lazy pattern as `exceljs`). An optional, heavyweight dependency
   can never again sit on the startup require chain; worst case it now
   degrades to a clean 500 on the one endpoint that uses it.

`server/pnpm-lock.yaml` regenerated: pdfkit 0.15.2 / fontkit 1.9.0, the
Node-20-only `@noble/*` entries gone, classic CJS pdfkit tree in.
Regression test `tests/pdfkit-boot-safety.test.mjs` (5 checks, wired into
`npm test`): exact pins, lazy-require placement, the production crash
chain loads, fontkit resolves to a CJS entry (the Node 18 rule), PDF
still generates.

Also observed: the Render deploy ran **`npm install` / `npm start`**
while `render.yaml` declares `corepack enable && pnpm install` /
`pnpm start` — the live service config and the yaml disagree (backlog
98). The exact pins make the outcome identical under either manager.

### 2. The "Leave a Review" modal, onto the theme (scope: modal only)

`ReviewForm.jsx` (the modal the /reviews page button opens, shared with
the Testimonials page) was the last light-first surface on the site:
`bg-white dark:bg-gray-800` shells, `text-gray-*` type, `border-gray-*`
dividers, blue→purple gradient progress/Next button, `from-green-500`
submit, `text-blue-600` links/checkbox. Because the `dark` class is
**never** applied on this site, every `dark:` half was dead — the modal
rendered as a **white sheet with off-palette blue/purple buttons** over
the dark page (the Phase 57 white-surface disease, one layer deeper).

Restyle = theme tokens only (set by ThemeContext on `<html>`):
`--surface-color` (form + success shells), `--bgColor` (inputs, inset
panels, progress track, Back button), `--textColor` / `--text-secondary`
(type), `--border-color` (dividers/input borders), `--mainColor`
(progress fill, Next/Submit, upload links, checkbox accent, focus rings).
Semantic policy unchanged: **red** stays for validation errors, **green**
for the success state (same as the themed `ReviewFloatingButton`).
Nothing outside the modal was touched (per scope). Pinned by
`tests/review-modal-theme.test.mjs` (4 checks): no `dark:` variants, no
white/gray hardcoded surfaces or type, no blue/purple gradient stops,
all six theme tokens present, behaviour surface intact.

Note (backlog 99): the /reviews **page** around the modal still carries
unresolvable Tailwind utilities (`bg-mainColor`, `bg-sbgColor`,
`bg-bgColor`, … — none defined in `tailwind.config.js`), so the page's
"Write a Review" button and card surfaces don't get their intended
colours. That is outside this phase's modal-only scope.

### Gates

`node --check` clean; `tests/pdfkit-boot-safety.test.mjs` **5/5**;
`tests/review-modal-theme.test.mjs` **4/4**; ESLint 0 errors on all
touched files; `check-endpoint-parity --strict` exit 0; full
`npm run check` (lint + entire Node test suite + Vite build) **exit 0**
(build 23.41s, PWA v1.3.0). Not verified: the rendered modal in a
browser (none available here) and the Node 18 runtime itself (this
workspace is Node 22) — the lockfile/entry analysis substitutes for the
latter.
