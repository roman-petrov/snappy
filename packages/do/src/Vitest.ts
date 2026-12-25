import { Run } from "./Run";

const run = (update = false) => Run.shell(update ? `bun test --isolate --update-snapshots` : `bun test --parallel=4`);

export const Vitest = { run };
