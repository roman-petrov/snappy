import type { SsrEntry } from "./core/SiteSsr";

const load = async (): Promise<SsrEntry> => import(`#site-ssr`);

export const SsrBundle = { load };
