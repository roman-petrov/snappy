<!-- cspell:word bunfig Knip knip tsx undici -->

# 🥟 Full migration to the Bun toolchain

## 💡 Concept

**Tooling migration, deferred.** Move Snappy’s checks from standalone ESLint, Prettier, Vitest, and `tsc` onto the tools
built into Bun 1.5: `bun test`, `bun fmt`, `bun check`, and `bun lint`. Keep the `bun do …` command names, so CI and
local scripts stay the same.

A trial on Bun 1.5.0 (`9749a871a`, 22 Dec 2026) got tests, formatting, and type checking working, then the trial was
reverted. The repository stays on Vitest, Prettier, ESLint, and `tsc` until the gaps below are closed. Production
already runs on Bun, and [`.bun-version`](../../../.bun-version) already pins 1.5.0. This idea is only about the
developer toolchain.

Retry when the readiness list at the end is true. Re-measure on the Bun version current at that time; the numbers below
are from the trial, not a promise.

### Current commands

| Check  | Command today                 | Bun replacement |
| ------ | ----------------------------- | --------------- |
| Tests  | `bun do test` → Vitest        | `bun test`      |
| Format | `bun do prettier` → Prettier  | `bun fmt`       |
| Types  | `bun do tsc` → `tsc --noEmit` | `bun check`     |
| Lint   | `bun do eslint` → ESLint 9    | `bun lint`      |

## 🚀 Benefits

The useful part of the migration is running checks on the same runtime as production, and dropping slow separate tools
where Bun already matches the project.

- **Tests see Bun bugs.** Vitest runs on Node. During the trial, `bun test` failed 28 billing tests because
  `PayloadProxy` answered 500 under Bun: `@fastify/http-proxy` calls `pool.request`, and Bun’s undici pool does not have
  that method. Vitest had been green. A local `{ http: {} }` workaround returned 200. That fix was reverted with the
  rest of the trial, so the production risk is still open if Bun 1.5 is already deployed.
- **Type checking is much faster.** `tsc --noEmit` took 10.6 s before the trial and 6.7 s on a later run. `bun check`
  took about 0.3–0.5 s for 1,203 files. Both reported zero errors on this tree.
- **Formatting is much faster.** Prettier took 6.9 s. `bun fmt` was about 0.1 s once the config was plain JavaScript.
- **Lint can be faster without leaving the ESLint config.** ESLint took 36–37 s. `bun lint --type-aware` took 10.7 s on
  the same rules and reported no problems, then exited with code 2 because 4 rules did not run.
- **Existing Vitest tests can stay.** In `bun test`, `"vitest"` is a built-in module. The suite can keep
  `import { describe, expect, it, vi } from "vitest"`, including hoisted `vi.mock`. A rewrite to `"bun:test"` is
  unnecessary for the migration itself.
- **One runtime for scripts.** `bun do test`, `bun do prettier`, and `bun do tsc` can call the built-in commands
  directly. `bun test`, `bun fmt`, and `bun check` can also be run by hand.
- **Fewer moving parts, later.** After a complete switch, `vitest`, `prettier`, and eventually ESLint packages can
  leave, but only when types, the editor, and lint rules no longer need them.

Local full-check time is the main day-to-day gain. In CI the jobs already run in parallel, so the wall-clock win there
is smaller.

## ⚠️ Problems found in the trial

### 🧪 Tests

Bare `bun test` started at 1,043 passed and 40 failed, plus a `requestAnimationFrame` error. After the proxy workaround,
a CSS-module preload, one assertion change, and `--isolate`, `bun do test` passed in about 4.8 s.

- `bun test` does not read `vitest.config.ts`. Options go in `bunfig.toml`.
- Bun does not compile `.module.scss` the way Vitest does. Snapshots of `Tap` lost their class names (`class=""`). The
  trial added a preload plugin that copies Vitest’s CSS-module mock names: `_<style>_<sha1>`.
- `HttpServer` expected the abort text `terminated`. Bun reported `ECONNRESET`.
- jsdom removes `requestAnimationFrame` when a test window closes. Bun runs files in one process, so the next file can
  throw. `bunfig.toml` `isolate = true` did not stop that leak. `bun test --isolate` did. `--parallel` was faster and
  once failed with 5 failures.
- `vi.mock` is hoisted. `mock.module()` from `bun:test` is not. The suite has 31 `vi.mock` calls and 15 `vi.hoisted`
  calls, so a native rewrite would have to move mocks ahead of imports or use hoisted `jest.mock`.
- The `vitest` package stayed installed for types only. `bun-types/vitest` types `vi.mock` as `void | Promise<void>`,
  and ESLint `no-floating-promises` then asks for `void vi.mock(...)`. The installed `vitest` types return `void`, which
  matches the current files.
- `@vitest/eslint-plugin` still matches the current imports. A move to `"bun:test"` would need different lint rules and
  a rewrite of about 600 `vi.*` calls.

### 🎨 Format

- `bun fmt` and `bun lint` could not load the project configs. `packages/do/src/config/esm/*.js` load TypeScript through
  `tsx` and top-level `await`, and that hangs or exits under Bun.
- `bun fmt` reads Prettier config, and it refused to run while the config listed `prettier-plugin-pkg`. The trial
  removed the plugin only after all project `package.json` files already matched Prettier without it.
- The editor still formats with the Prettier extension. `bun fmt` has no language server, so the `prettier` package
  stays even if CI switches.

### 📘 Types

- `bun check` follows TypeScript 7.1. The editor and ESLint use the pinned `typescript` 6.0.3. On the trial tree both
  checkers reported zero errors, and a later mismatch is still possible.
- `bun check` has no language server. The editor keeps using the workspace TypeScript.
- `bun check` does not replace ESLint. Type-aware lint rules are a separate pass.

### 🔍 Lint

Lint was left on ESLint on purpose. A later measurement with a temporary config that Bun could load showed the remaining
cost.

- The committed `eslint.config.js` still fails under `bun lint`: `It exited before it exported a config`.
- Of 759 enabled rules, 392 ran natively and 367 ran as JavaScript from `node_modules`. `unicorn`, `regexp`,
  `functional`, `perfectionist`, and the Vitest plugin stay installed.
- Four rules did not run, and `bun lint` exited with code 2:

  | Rule                                                     | Missing API                           |
  | -------------------------------------------------------- | ------------------------------------- |
  | `@typescript-eslint/no-unsafe-class-instance-assignment` | `TypeChecker.getContextualType`       |
  | `functional/immutable-data`                              | `TypeChecker.getBaseConstraintOfType` |
  | `functional/prefer-tacit`                                | `TypeChecker.getBaseConstraintOfType` |
  | `vitest/unbound-method`                                  | `Program.getSourceFile`               |

  JavaScript rules under `bun lint --type-aware` receive only a small type API. A rule that reads anything else is
  skipped. Native `@typescript-eslint` rules, including `unbound-method`, do run.

- Turning those 4 rules off would hide little in the current tree, except `functional/immutable-data`. That rule is
  already off in tests, configs, and hooks, and 48 files disable it locally. In the remaining sources it is what catches
  accidental `push`, `sort`, or property writes. `prefer-tacit` is stylistic. The project has no linted `class`
  declarations, so the class-instance rule currently has little to check. `vitest/unbound-method` mostly repeats
  `@typescript-eslint/unbound-method`.
- Type-aware `bun lint` uses the `bun check` checker, so lint would also move to TypeScript 7.1 while the editor stays
  on ESLint and TypeScript 6.
- `bun lint` has no language server. The ESLint extension stays.
- `bun lint --doctor` noted that built-in `react-hooks` rules match 7.1.1. The installed package is 7.1.1; the doctor
  message still said 7.0.0.

### 📦 What the trial did not remove

Even the successful part of the trial kept ESLint, its plugins, `typescript`, `jsdom`, and `vitest` for types. `knip`,
the Vitest ESLint plugin, and `bun do` command names also stayed. A full ecosystem migration is blocked mainly by lint
and the editor, and by test runtime gaps around CSS modules and jsdom isolation.

## ✅ Ready to retry when

- `bun lint` loads the repository ESLint config, or the config is plain JavaScript that both Node and Bun can import.
- The 4 type-aware JavaScript rules run under `bun lint --type-aware`, or Bun ships native versions with the same
  reports. `--allow-unsupported` is not enough for CI.
- `bun check` and `bun lint` agree with the TypeScript version the editor uses, or the editor is moved to that version
  on purpose.
- Editor diagnostics for lint and format still work. That means a language server for `bun lint` and `bun fmt`, or a
  conscious decision to keep ESLint and Prettier in the editor only.
- `bun test` can keep the current Vitest suite: CSS-module class names, jsdom lifecycle, and snapshot stability, without
  a one-off preload that the next Bun release can break. `--isolate` is acceptable if it stays reliable.
- `bun-types` types for `"vitest"` work with the repository ESLint rules, so the `vitest` package is no longer required
  just for types.
- `bun fmt` either supports the Prettier plugins the repo needs, or the repo still needs none.
- A fresh measurement on that Bun version shows the same checks passing: tests, format, types, lint, Knip, and the
  server build.

Until then, keep Vitest, Prettier, ESLint, and `tsc`. The `PayloadProxy` failure under Bun is a separate production bug
and does not need to wait for this migration.

## 👤 How the user experiences it

1. The team leaves `bun do test`, `bun do prettier`, `bun do tsc`, and `bun do eslint` as they are.
2. When a new Bun release claims the gaps above are closed, someone re-runs the trial on a branch: config loading,
   `bun test`, `bun fmt`, `bun check`, and `bun lint --type-aware`.
3. If every check matches the current tools, the `bun do` commands switch underneath and the unused packages are
   removed.
4. If any check still drops a rule, disagrees with the editor, or needs a fragile test preload, the branch is discarded
   and this note is updated with the new Bun version.
