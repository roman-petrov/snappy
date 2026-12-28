<!-- cspell:word bunfig Drizzle drizzle-kit oRPC TanStack Streamdown remend lockfile Fastify tsx globby LightningCSS PostCSS sass-embedded WebSocket S3Client postcss-selector-parser WebView Capacitor OpenAPI -->

# 🧰 Stack modernization on Bun

## 🎯 Concept

**Engineering exploration.** Review Snappy's stack after the Bun 1.5 migration and collect concrete simplifications:
replace heavy or duplicated dependencies with Bun-native APIs, and drop custom code where a modern library covers the
same job. No implementation is included in this idea; work is split into independent phases below.

Goal: **less code, fewer dependencies, faster runtime and CI, smaller compiled server** — with the same behavior and
quality bar.

## 🔍 Current stack

Already modern:

- Bun 1.5 runtime, bundler, `bun check` / `bun lint` / `bun fmt` / `bun test`, `bun compile --trim`.
- React 19, Better Auth, Zod 4, MCP tooling, Vite removed.
- `bun lint --doctor`: 1 180 files and 659 rules run natively in Bun.

Remaining heavy or custom areas:

- **Server:** Fastify 5 + `@fastify/{cookie,static,websocket,http-proxy}` + `ws`; dev server already runs on `Bun.serve`
  (`packages/do-dev/src/ServerDev.ts`).
- **Database:** Prisma 7 generates 17 files / ~16 000 lines for 9 small models (`packages/db-core/src/generated`), 66
  Prisma entries in `bun.lock`.
- **Storage:** `@aws-sdk/client-s3` (~88 lock entries) behind the 104-line `packages/s3-core/src/S3Core.ts`.
- **Streaming markdown:** custom `@snappy/remend` (~1 000 production lines + ~1 000 test lines).
- **RPC and Sync:** custom `@snappy/rpc` (~2.1k production lines + ~2.6k test lines).
- **Styles build:** `BunScss` + PostCSS + `postcss-selector-parser` + LightningCSS + `sass-embedded`.
- **Tooling:** `do` runner, `tsx`, `globby`, `yaml`, and an ESLint remainder next to native `bun lint`.
- **Deploy:** compiled server binary; the local development build is ~200 MB.
- **Android:** custom WebView host (~1.1k Java lines in `packages/app-android`).

## 🚀 Opportunities

### 🖥️ Server runtime

**Fastify → `Bun.serve`** (high impact, medium risk).

- Replace Fastify with `Bun.serve`: native `routes`, WebSocket, `CookieMap`, `Bun.file`, TLS.
- Remove `fastify`, `@fastify/cookie`, `@fastify/static`, `@fastify/websocket`, `@fastify/http-proxy`, `ws`,
  `@types/ws`.
- Better Auth already accepts `Request` and returns `Response`; mount its handler directly.
- Simplify `packages/rpc/src/socket/Socket.ts`: native `ServerWebSocket` replaces `ws` + `Socket.node`.
- Unify development and production routing/proxy code instead of maintaining two servers.
- Caveats: production enables HTTP/2 and a custom SNI callback (`TrustedHost.sni`); verify `Bun.serve` support. Billing
  proxy (`packages/app-server/src/core/billing/PayloadProxy.ts`) must be rewritten on `fetch` + streaming while keeping
  payload parsing tests green. Static files, HTML cache, SPA fallback, and security headers need adaptation.

### 🗄️ Database

**Prisma → Drizzle ORM + `Bun.sql`** (high impact, medium risk).

- Snappy has ~9 small models and ~600 lines of queries/transactions in `packages/db-core/src`.
- Drizzle has an official `bun-sql` adapter and a Better Auth Drizzle adapter.
- Removes the 16k generated lines, `prisma`, `@prisma/client`, `@prisma/adapter-pg`; smaller compiled binary and faster
  cold start; native prepared statements and binary protocol via `Bun.sql`.
- Keep schema and migrations explicit with `drizzle-kit`; baseline current schema before switching.
- Must re-verify balance, idempotent top-up, Robokassa webhook, and user deletion tests — money and transactions are
  involved.

### 🪣 S3 storage

**AWS SDK → native `Bun.S3Client`** (high impact, low risk).

- `s3-core` only needs put, get, delete, list/purge.
- `new Bun.S3Client({ endpoint, region, accessKeyId, secretAccessKey, bucket })` replaces `@aws-sdk/client-s3` and its
  transitive packages.
- Return `S3File` / `Bun.file` streams instead of Node `Readable`.
- Verify Reg.ru endpoint (`https://s3.regru.cloud`), path style, region, and image streaming in integration tests.

### 🩹 Remend

**Custom markdown repair → npm `remend`** (medium impact, low risk).

- `packages/remend` has ~1 000 production lines for fixing incomplete streaming Markdown.
- `remend` from Vercel/Streamdown is a zero-dependency package with the same purpose.
- Keep Snappy tests as a conformance suite; compare tables, nested lists, links, and emphasis edge cases.
- Do **not** replace all of `ai-stream` with Streamdown: custom themes, interactive tables/lists, and streaming Shiki
  highlighting are product-specific.

### 🛠️ Tooling quick wins

Small, safe simplifications:

- Drop `tsx`: run `packages/do/src/main.server.ts` with `bun`; remove the `Tsx.import` shim and `.js` config wrappers.
- Replace `globby` with `Bun.Glob` in `coder-cli/src/Ignore.ts` and `do/src/mcp/tools/McpToolConventions.ts`.
- Replace `yaml` parsing in `packages/config/src/Secrets.ts` with `Bun.YAML` where document-preserving edits are not
  required.
- Migrate `packages/node/src/Process.ts` and background spawning from `node:child_process` to `Bun.spawn`.
- Remove dead `packages/node/src/HttpProxy.ts` (used only by its own test); move test helpers from `HttpServer.ts` to
  `Bun.serve` if convenient.
- Add `--incremental` to `bun check` in `packages/do/src/commands/Check.ts`.
- Add `--production` and consider `--trim-locales` to `bun compile`; inspect binary size with `--explain=trim` /
  `--metafile`.
- Keep checking `bun lint --doctor` after Bun updates; migrate remaining rules from `eslint.remaining.config.js` and
  `packages/do/src/config/eslint` into `bunfig.toml` to eventually remove ESLint and its plugins.

### 🔌 RPC and Sync

**Custom RPC/Sync → oRPC or TanStack Query** (high risk, defer).

- Custom RPC/Sync is ~2.1k production lines, well tested, and tailored to live documents/lists.
- oRPC could replace protocol/client/register glue (~600–800 lines); TanStack Query + socket invalidation could replace
  `Sync` (~900 lines) but changes cache semantics and reconnect behavior.
- Revisit only when external API/OpenAPI, more clients, or many more live screens justify the migration. Since the
  contract has only a few modules, keep it for now.

### 🎨 CSS pipeline

**Bun CSS modules experiment** (optional, measure first).

- Bun has built-in CSS modules and a LightningCSS-compatible parser; SCSS still needs `sass-embedded`.
- Possible reduction: keep SCSS compilation only; let Bun handle CSS modules, hashing, and minification; drop
  `postcss-selector-parser` and `lightningcss` and part of `BunScss`.
- Must compare CSS payload size: Snappy deliberately uses short deterministic class names, font extraction, and unused
  CSS pruning. Keep the current pipeline if the bundle regresses.

### 📱 Android

**WebView host → Capacitor** (optional, low priority).

- Custom Java host is compact and handles Snappy-specific bridges, overlay, shake, file sharing, and external links.
- Capacitor could reduce native glue, but adds plugins/asset sync and may lose custom behavior. Revisit only if Android
  maintenance becomes painful.

## 🧷 What to keep

- Custom `@snappy/router`, app-router/RouteStage, Store, and Motion/SlideTrack: small, SSR-aware, tailored to gestures
  and stack transitions; generic libraries add dependencies without covering the same behavior.
- UI state/view pattern, SCSS theme system, Better Auth, Zod, React 19.
- Stylelint, cspell, markdownlint, knip, jscpd: each checks a distinct concern and has no Bun-native replacement.
- Streamdown replacement for the whole `ai-stream`: too coupled to custom interactive rendering.

## 🗺️ Rollout plan

- **Phase 1 — quick wins:** Bun S3 client; remove `tsx` / `globby`; `Bun.spawn` in `Process`; `--incremental` for
  `bun check`; `--production` and binary analysis for `bun compile`.
- **Phase 2 — code reduction:** replace custom `remend` with npm `remend` after conformance tests; remove dead
  `HttpProxy`; optional YAML cleanup; optional Bun CSS modules experiment.
- **Phase 3 — database:** introduce Drizzle schema and `drizzle-kit`; migrate `db-core` and Better Auth adapter; remove
  Prisma and generated client; run billing and auth tests.
- **Phase 4 — server runtime:** implement production `Bun.serve` (and unify dev), move RPC/tunnel sockets to native Bun
  WebSocket, rewrite billing proxy streaming, remove Fastify and `ws` packages.
- **Phase 5 — later:** evaluate oRPC/TanStack Query, React Compiler, Capacitor, and ESLint removal as Bun lint evolves.

## ✅ Verification

- Each phase is a separate change set and must pass `bun do ci`.
- Measure before/after: `bun.lock` package count, `dist/server` binary size, cold start, test/CI duration, and browser
  bundle size for CSS changes.
- Keep behavior contracts covered by existing tests; add integration tests for S3, billing proxy, and database
  transactions before removing old implementations.
