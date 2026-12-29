import { _ } from "@snappy/core";

const hosts = (host: string, allowLocalhost = false) => [
  `www.${host.toLowerCase()}`,
  host.toLowerCase(),
  ...(allowLocalhost ? [`localhost`, `127.0.0.1`] : []),
];

const allows = (host: string, request: Request, allowLocalhost = false) =>
  _.attempt(() => {
    const { hostname } = new URL(request.url);

    return hosts(host, allowLocalhost).includes(hostname.toLowerCase());
  }) ?? false;

export const TrustedHost = { allows, hosts };
