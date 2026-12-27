/* cspell:word atrule */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable regexp/no-super-linear-backtracking */
import type { BunPlugin } from "bun";

import { _ } from "@snappy/core";
import { File } from "@snappy/node";
import { transform } from "lightningcss";
import { createHash } from "node:crypto";
import { basename, dirname, relative, resolve } from "node:path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import * as sass from "sass-embedded";

export type ScssPluginConfig = {
  minify?: boolean;
  onModule?: (module: { classes: readonly string[]; keyframes: readonly string[] }) => void;
  root?: string;
};

// Workaround for https://github.com/oven-sh/bun/issues/18258
export const ScssPlugin = ({ minify = false, onModule, root = process.cwd() }: ScssPluginConfig = {}): BunPlugin => {
  const compiled = new Map<string, string>();

  const renameModuleLocals = (css: string, path: string) => {
    const rootNode = postcss.parse(css, { from: path });
    const file = relative(root, path).replaceAll(`\\`, `/`);
    const classes: Record<string, string> = {};
    const keyframes = new Map<string, string>();

    // Short deterministic names keep CSS and class-map payloads compact.
    const shortName = (name: string) => {
      const alphabet = `_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789`;

      const hex = createHash(`sha256`)
        .update(file + name)
        .digest(`hex`);

      const seed = (_.hex(hex.slice(0, 8)) ?? 0) % alphabet.length ** 4;

      const raw = _.gen(4, index =>
        alphabet.charAt(Math.trunc(seed / alphabet.length ** index) % alphabet.length),
      ).join(``);

      return /^\d/u.test(raw) ? `_${raw}` : raw;
    };

    const escapeRegExp = (value: string) => value.replaceAll(/[$()*+.?[\\\]^{|}]/gu, `\\$&`);

    rootNode.walkAtRules(/keyframes$/u, rule => {
      const name = rule.params.trim();
      const replacement = shortName(name);
      keyframes.set(name, replacement);
      rule.params = replacement;
    });

    rootNode.walkDecls(/^animation(?:-name)?$/u, decl => {
      for (const [name, replacement] of keyframes) {
        decl.value = decl.value.replaceAll(new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, `gu`), replacement);
      }
    });

    rootNode.walkRules(rule => {
      const { parent, selector } = rule;
      if (parent?.type === `atrule` && parent.name.endsWith(`keyframes`)) {
        return;
      }

      rule.selector = selectorParser(selectors => {
        selectors.walkClasses(node => {
          let current = node.parent;
          while (current !== undefined) {
            if (current.type === `pseudo` && current.value === `:global`) {
              return;
            }
            current = current.parent;
          }
          const name = _.camelCase(node.value);
          const replacement = shortName(name);
          classes[name] = replacement;
          node.value = replacement;
        });
      }).processSync(selector);
    });

    return { classes, css: rootNode.toString(), keyframes: [...keyframes.values()] };
  };

  const writeDeclarations = (path: string, classes: Record<string, string>) => {
    const name = `__${_.pascalCase(basename(path).split(`.`)[0] ?? ``)}`;
    const properties = Object.keys(classes).map(className => `  readonly ${className}: ${JSON.stringify(className)};`);
    const content = [`declare const ${name}: {`, ...properties, `};`, `export default ${name};`, ``].join(`\n`);
    const declarationsPath = `${path}.d.ts`;

    if (!File.exists(declarationsPath) || File.read(declarationsPath) !== content) {
      File.write(declarationsPath, content);
    }
  };

  const resolveCssImports = (css: string, sourcePath: string) => {
    const directory = dirname(sourcePath);

    const relativeUrl = (target: string) => {
      const path = relative(directory, target).replaceAll(`\\`, `/`);

      return path.startsWith(`.`) ? path : `./${path}`;
    };

    return css.replaceAll(/@import\s+url\(\s*["'](?<specifier>[^"']+)["']\s*\)\s*;?/gu, (match, specifier: string) => {
      if (specifier.startsWith(`.`) || specifier.startsWith(`/`) || /^[a-z][\d+\-.a-z]*:/iu.test(specifier)) {
        return match;
      }

      const resolved = Bun.resolveSync(specifier, directory);
      if (!resolved.endsWith(`.css`)) {
        return `@import url("${relativeUrl(resolved)}")`;
      }

      const importedDirectory = dirname(resolved);
      const imported = File.read(resolved);

      return imported.replaceAll(/url\(\s*["']?(?<url>[^"')]+)["']?\s*\)/gu, (urlMatch, url: string) =>
        url.startsWith(`data:`) || url.startsWith(`http:`) || url.startsWith(`https:`) || url.startsWith(`#`)
          ? urlMatch
          : `url("${relativeUrl(resolve(importedDirectory, url))}")`,
      );
    });
  };

  return {
    name: `snappy-scss`,
    setup: build => {
      const namespace = `snappy-scss`;
      const prefix = `${namespace}:`;

      build.onResolve({ filter: /^snappy-scss:/u }, args => {
        const [path] = args.path.slice(prefix.length).split(`?`);

        return { namespace, path: path ?? `` };
      });
      build.onLoad({ filter: /.*/u, namespace }, ({ path }) => ({
        contents: compiled.get(path) ?? ``,
        loader: `css`,
        resolveDir: dirname(path),
      }));
      build.onLoad({ filter: /\.scss$/u }, async ({ path }) => {
        const result = await sass.compileAsync(path, { importers: [new sass.NodePackageImporter(root)] });
        const compiledCss = resolveCssImports(result.css, path);

        if (path.endsWith(`.module.scss`)) {
          const { classes, css, keyframes } = renameModuleLocals(compiledCss, path);
          writeDeclarations(path, classes);
          onModule?.({ classes: Object.values(classes), keyframes });

          const transformed = transform({ code: Buffer.from(css), filename: path, minify });
          const version = createHash(`sha256`).update(transformed.code).digest(`hex`).slice(0, 8);
          compiled.set(path, transformed.code.toString());

          return {
            contents: [
              `import ${JSON.stringify(`${prefix}${path}?v=${version}`)};`,
              `export default ${JSON.stringify(classes)};`,
            ].join(`\n`),
            loader: `js`,
            resolveDir: dirname(path),
          };
        }

        const version = createHash(`sha256`).update(compiledCss).digest(`hex`).slice(0, 8);
        compiled.set(path, compiledCss);

        return {
          contents: `import ${JSON.stringify(`${prefix}${path}?v=${version}`)};`,
          loader: `js`,
          resolveDir: dirname(path),
        };
      });
    },
  };
};

// Default instance for Bun's development server.
export default ScssPlugin();
