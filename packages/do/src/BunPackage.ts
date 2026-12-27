/* cspell:word atrule napi */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-try-statements */
/* eslint-disable regexp/no-super-linear-backtracking */
import { Console, Directory, File } from "@snappy/node";
import { build, type BuildArtifact } from "bun";
import { readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { brotliCompressSync } from "node:zlib";
import postcss from "postcss";

import type { CommandRun } from "./Command";

import { ScssPlugin } from "./BunScss";

type PackageName = `admin` | `app` | `site`;

const packageConfig: Record<PackageName, { base: string; faviconHref: string; manifest: boolean }> = {
  admin: { base: `/admin/`, faviconHref: `favicon.svg`, manifest: false },
  app: { base: `/app/`, faviconHref: `favicon.svg`, manifest: true },
  site: { base: `/`, faviconHref: `/favicon.svg`, manifest: false },
};

type BuildLog = { message: string; position?: null | { file: string; line: number } };

const reportFailure = (logs: readonly BuildLog[]) => {
  const format = (log: BuildLog) =>
    log.position === null || log.position === undefined
      ? log.message
      : `${log.message} (${log.position.file}:${log.position.line})`;

  for (const log of logs) {
    Console.errorLine(format(log));
  }
};

const extractFonts = (out: string, base: string) => {
  const assets = join(out, `assets`);
  const preloads = new Set<string>();

  for (const name of readdirSync(assets)) {
    if (name.endsWith(`.css`)) {
      const path = join(assets, name);
      const root = postcss.parse(File.read(path), { from: path });
      root.walkAtRules(`font-face`, rule => {
        let family = ``;
        let range = ``;
        let src: postcss.Declaration | undefined;
        rule.walkDecls(decl => {
          switch (decl.prop) {
            case `font-family`: {
              family = decl.value.toLowerCase();

              break;
            }
            case `src`: {
              src = decl;

              break;
            }
            case `unicode-range`: {
              range = decl.value.toLowerCase();

              break;
            }
            // No default
          }
        });
        if (src === undefined) {
          return;
        }
        src.value = src.value.replaceAll(
          /url\(\s*["']?data:font\/(?<format>[\d+\-.a-z]+);base64,(?<data>[^"')]+)["']?\s*\)/gu,
          (_match, format: string, data: string) => {
            const extension = format === `woff2` ? `woff2` : `woff`;
            const hash = new Bun.CryptoHasher(`sha256`).update(data).digest(`hex`).slice(0, 8);
            const file = `font-${hash}.${extension}`;
            const target = join(assets, file);
            if (!File.exists(target)) {
              File.write(target, Buffer.from(data, `base64`));
            }
            const href = `${base}assets/${file}`;
            if (family.includes(`inter`) && (range.includes(`400-45f`) || range.includes(`u+??`))) {
              preloads.add(href);
            }

            return `url("${href}")`;
          },
        );
      });
      File.write(path, root.toString());
    }
  }

  return [...preloads];
};

const pruneUnusedCss = (out: string, moduleClasses: ReadonlySet<string>, moduleKeyframes: ReadonlySet<string>) => {
  if (moduleClasses.size === 0) {
    return;
  }

  const assets = join(out, `assets`);
  const files = readdirSync(assets);
  const usedTokens = new Set<string>();

  for (const name of files) {
    if (name.endsWith(`.js`)) {
      const script = File.read(join(assets, name));
      for (const match of script.matchAll(/["'`]\w{4,5}["'`]/gu)) {
        usedTokens.add(match[0].slice(1, -1));
      }
    }
  }

  for (const name of files) {
    if (name.endsWith(`.css`)) {
      const path = join(assets, name);
      const root = postcss.parse(File.read(path), { from: path });
      const removed: postcss.Rule[] = [];

      root.walkRules(rule => {
        const { parent, selector } = rule;
        if (parent?.type === `atrule` && parent.name.endsWith(`keyframes`)) {
          return;
        }

        const classes = [...selector.matchAll(/\.\w[\w-]*/gu)].map(match => match[0].slice(1));

        if (classes.length === 0 || !classes.every(className => moduleClasses.has(className))) {
          return;
        }
        if (classes.some(className => usedTokens.has(className))) {
          return;
        }

        removed.push(rule);
      });

      for (const rule of removed) {
        const { parent } = rule;
        rule.remove();
        if (parent?.type === `atrule` && parent.nodes.length === 0) {
          parent.remove();
        }
      }

      if (moduleKeyframes.size > 0) {
        const referenced = new Set<string>();
        root.walkDecls(/^animation(?:-name)?$/u, decl => {
          for (const match of decl.value.matchAll(/\w[\w-]*/gu)) {
            referenced.add(match[0]);
          }
        });
        root.walkAtRules(/keyframes$/u, rule => {
          const keyframe = rule.params.trim();
          if (moduleKeyframes.has(keyframe) && !referenced.has(keyframe)) {
            rule.remove();
          }
        });
      }

      File.write(path, root.toString());
    }
  }
};

const injectHtml = (html: string, name: PackageName, fontPreloads: readonly string[]) => {
  const config = packageConfig[name];

  const links = [
    ...fontPreloads.map(
      href => `<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin="anonymous" />`,
    ),
    `<link rel="icon" type="image/svg+xml" href="${config.faviconHref}" />`,
  ];

  if (config.manifest) {
    links.push(`<link rel="manifest" href="manifest.webmanifest" />`);
  }

  const result = html.replace(`<!-- HTML-HEAD-PLACEHOLDER -->`, links.join(`\n    `));

  return result.replace(/<link rel="stylesheet"[^>]*>/u, match => {
    const href = /href="(?<href>[^"]+)"/u.exec(match)?.groups?.[`href`];
    if (href === undefined) {
      return match;
    }

    return `<link rel="preload" as="style" href="${href}" crossorigin />\n    ${match}`;
  });
};

const relocateHtml = (out: string, outputs: readonly BuildArtifact[]) => {
  const html = outputs.find(output => output.path.endsWith(`.html`));
  if (html === undefined) {
    throw new Error(`HTML entrypoint was not emitted for ${out}`);
  }

  const target = join(out, `index.html`);
  if (html.path !== target) {
    renameSync(html.path, target);
  }

  return target;
};

const compressDirectory = (dir: string) => {
  const minBytes = 1024;

  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(path);
      } else if (
        [`.css`, `.html`, `.js`, `.svg`].some(extension => entry.name.endsWith(extension)) &&
        statSync(path).size >= minBytes
      ) {
        File.write(`${path}.br`, brotliCompressSync(File.bytes(path)));
      }
    }
  };

  walk(dir);
};

const writeAnalyze = (root: string, name: string, outputs: readonly BuildArtifact[]) => {
  const rows = outputs
    .toSorted((left, right) => left.path.localeCompare(right.path))
    .map(output => {
      const size = File.exists(output.path) ? statSync(output.path).size : 0;

      return `<tr><td>${relative(root, output.path)}</td><td>${output.kind}</td><td>${size}</td></tr>`;
    })
    .join(`\n`);

  Directory.ensure(join(root, `.analyze`));
  File.write(
    join(root, `.analyze`, `${name}.html`),
    `<!doctype html><meta charset="utf-8"><title>${name}</title><table><thead><tr><th>File</th><th>Kind</th><th>Bytes</th></tr></thead><tbody>${rows}</tbody></table>`,
  );
};

const buildPackage = async (root: string, name: PackageName): Promise<number> => {
  const cwd = join(root, `packages`, name);
  const out = join(root, `dist`, name);
  const config = packageConfig[name];
  const generatedClasses = new Set<string>();
  const generatedKeyframes = new Set<string>();
  Directory.remove(out);
  Directory.ensure(out);

  const result = await build({
    entrypoints: [join(cwd, `index.html`), join(root, `packages`, `ui`, `src`, `Vendor.ts`)],
    minify: true,
    naming: {
      asset: `assets/[name]-[hash].[ext]`,
      chunk: `assets/[name]-[hash].[ext]`,
      entry: `assets/[name]-[hash].[ext]`,
    },
    outdir: out,
    plugins: [
      ScssPlugin({
        minify: true,
        onModule: ({ classes, keyframes }) => {
          for (const className of classes) {
            generatedClasses.add(className);
          }
          for (const keyframe of keyframes) {
            generatedKeyframes.add(keyframe);
          }
        },
        root,
      }),
    ],
    publicPath: config.base,
    splitting: true,
    target: `browser`,
    throw: false,
  });

  if (!result.success) {
    reportFailure(result.logs);

    return 1;
  }

  for (const output of result.outputs) {
    if (output.path.endsWith(`.js`) && /[/\\]Vendor-[\da-z]+\.js$/u.test(output.path)) {
      rmSync(output.path, { force: true });
    }
  }
  pruneUnusedCss(out, generatedClasses, generatedKeyframes);
  const htmlPath = relocateHtml(out, result.outputs);
  const fontPreloads = extractFonts(out, config.base);
  File.write(htmlPath, injectHtml(File.read(htmlPath), name, fontPreloads));
  File.copy(join(root, `packages`, `ui`, `src`, `assets`, `favicon.svg`), join(out, `favicon.svg`));
  writeAnalyze(root, name, result.outputs);
  compressDirectory(out);

  return 0;
};

const run =
  (name: PackageName): CommandRun =>
  async root => {
    try {
      return await buildPackage(root, name);
    } catch (error: unknown) {
      Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));

      return 1;
    }
  };

const buildSsr = async (root: string, out = join(root, `dist`, `site`, `server`)): Promise<number> => {
  Directory.remove(out);
  Directory.ensure(out);

  const result = await build({
    entrypoints: [join(root, `packages`, `site`, `src`, `entry-server.tsx`)],
    external: [`@napi-rs/canvas`],
    naming: { asset: `[name]-[hash].[ext]`, chunk: `chunk-[hash].[ext]`, entry: `entry-server.[ext]` },
    outdir: out,
    plugins: [ScssPlugin({ root })],
    target: `bun`,
    throw: false,
  });

  if (!result.success) {
    reportFailure(result.logs);

    return 1;
  }

  for (const entry of readdirSync(out)) {
    if (entry !== `entry-server.js`) {
      rmSync(join(out, entry), { force: true, recursive: true });
    }
  }

  return File.exists(join(out, `entry-server.js`)) ? 0 : 1;
};

export const BunPackage = { buildSsr, run };
