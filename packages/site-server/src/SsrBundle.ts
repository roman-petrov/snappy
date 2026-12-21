import type { SsrEntry } from "./core/SiteSsr";

const load = async (): Promise<SsrEntry> => import(`../../../dist/site/server/entry-server.js`);

export const SsrBundle = { load };
