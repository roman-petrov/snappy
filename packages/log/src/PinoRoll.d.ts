declare module "pino-roll" {
  import type { DestinationStream } from "pino";

  type PinoRollOptions = {
    dateFormat?: string;
    file: string;
    frequency?: string;
    limit?: { count?: number; removeOtherLogFiles?: boolean };
    mkdir?: boolean;
    size?: string;
  };

  const pinoRoll: (options: PinoRollOptions) => Promise<DestinationStream>;

  export default pinoRoll;
}
