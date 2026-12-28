<!-- cspell:word bunfig oRPC TanStack Streamdown remend lockfile tsx globby LightningCSS PostCSS sass-embedded WebSocket postcss-selector-parser WebView Capacitor OpenAPI -->

# 🧰 Stack modernization on Bun

## 🎯 Concept

**Engineering exploration.** Review Snappy's stack after the Bun 1.5 migration and collect concrete simplifications:
replace heavy or duplicated dependencies with Bun-native APIs, and drop custom code where a modern library covers the
same job. No implementation is included in this idea; work is split into independent phases below.

Goal: **less code, fewer dependencies, faster runtime and CI, smaller compiled server** — with the same behavior and
quality bar.

## 🔍 Current stack

- **Streaming markdown:** custom `@snappy/remend` (~1 000 production lines + ~1 000 test lines).
- **RPC and Sync:** custom `@snappy/rpc` (~2.1k production lines + ~2.6k test lines).
- **Styles build:** `BunScss` + PostCSS + `postcss-selector-parser` + LightningCSS + `sass-embedded`.
- **Tooling:** `do` runner, `tsx`, `globby`, `yaml`, and ESLint for plugin and custom rules next to native `bun lint`.
- **Deploy:** compiled server binary; the local development build is ~200 MB.
- **Android:** custom WebView host (~1.1k Java lines in `packages/app-android`).

## 🚀 Opportunities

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
- Move test helpers from `HttpServer.ts` to `Bun.serve` if convenient.
- Add `--incremental` to `bun check` in `packages/do/src/commands/Check.ts`.
- Add `--production` and consider `--trim-locales` to `bun compile`; inspect binary size with `--explain=trim` /
  `--metafile`.
- Keep checking `bun lint --doctor` after Bun updates; migrate rules that Bun supports natively from
  `eslint.rules.config.js` and `packages/do/src/config/eslint` into `bunfig.toml`. Keep ESLint for plugin and custom
  rules that Bun lint does not support natively.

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

- **Phase 1 — quick wins:** remove `tsx` / `globby`; `Bun.spawn` in `Process`; `--incremental` for `bun check`;
  `--production` and binary analysis for `bun compile`.
- **Phase 2 — code reduction:** replace custom `remend` with npm `remend` after conformance tests; optional YAML
  cleanup; optional Bun CSS modules experiment.
- **Phase 3 — later:** evaluate oRPC/TanStack Query, React Compiler, Capacitor, and further migration of supported
  ESLint rules to Bun lint as it evolves.

## ✅ Verification

- Each phase is a separate change set and must pass `bun do ci`.
- Measure before/after: `bun.lock` package count, `dist/server` binary size, cold start, test/CI duration, and browser
  bundle size for CSS changes.
- Keep behavior contracts covered by existing tests.
