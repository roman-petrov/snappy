/* eslint-disable unicorn/no-null */
/* eslint-disable unicorn/try-complexity */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-try-statements */
import type { ServerApp, StaticMount } from "@snappy/server-module";

import { _, HttpStatus, MimeType } from "@snappy/core";
import { File } from "@snappy/node";
import { resolve, sep } from "node:path";

const serveFile = async (request: Request, root: string, name: string): Promise<Response> => {
  const hashedFile = (path: string) => /[-.]\w{8,}\./u.test(path.split(/[/\\]/u).at(-1) ?? ``);

  const decodeName = (value: string) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  };

  const safePath = (value: string) => {
    const decoded = decodeName(value);
    if (decoded === undefined) {
      return undefined;
    }
    if (decoded.includes(`\0`) || decoded.startsWith(`/`) || decoded.includes(`\\`)) {
      return undefined;
    }
    const resolvedRoot = resolve(root);
    const target = resolve(resolvedRoot, decoded);
    if (target !== resolvedRoot && !target.startsWith(`${resolvedRoot}${sep}`)) {
      return undefined;
    }

    return target;
  };

  const notFound = () => new Response(null, { status: HttpStatus.notFound });
  const target = safePath(name);
  if (target === undefined) {
    return notFound();
  }
  const info = await File.async.stat(target).catch(() => undefined);
  if (info?.isFile() !== true) {
    return notFound();
  }

  const compressed = `${target}.br`;

  const useCompressed =
    request.headers.get(`accept-encoding`)?.includes(`br`) === true && (await Bun.file(compressed).exists());

  const headers = new Headers({
    "content-type": Bun.file(target).type || MimeType.octetStream,
    "vary": `accept-encoding`,
  });
  if (useCompressed) {
    headers.set(`content-encoding`, `br`);
  }
  if (hashedFile(target)) {
    headers.set(`cache-control`, `public, max-age=${_.day.seconds * _.daysInYear}, immutable`);
  }

  return new Response(Bun.file(useCompressed ? compressed : target), { headers });
};

const register = (app: ServerApp, mounts: readonly StaticMount[]) => {
  for (const mount of mounts) {
    const prefix = mount.prefix.endsWith(`/`) ? mount.prefix : `${mount.prefix}/`;
    app.get(`${prefix}*`, async request => {
      const { pathname } = new URL(request.url);
      const name = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname;

      return serveFile(request, mount.root, name);
    });
  }
};

export const Static = { register, serveFile };
