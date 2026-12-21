import { ConfigValues } from "@snappy/config";
import { join } from "node:path";
import pino, { type DestinationStream } from "pino";
import pinoRoll from "pino-roll";

const roll = async (name: string): Promise<DestinationStream> =>
  pinoRoll({
    dateFormat: `yyyy-MM-dd`,
    file: join(ConfigValues.root, `.logs`, name),
    frequency: `daily`,
    limit: { count: 14, removeOtherLogFiles: true },
    mkdir: true,
    size: `20m`,
  });

const streams = {
  ai: await roll(`ai`),
  auth: await roll(`auth`),
  http: await roll(`http`),
  payment: await roll(`payment`),
};

const level = ConfigValues.production() ? `info` : `debug`;

export const FileLogger = (name: keyof typeof streams) => pino({ level }, streams[name]);
