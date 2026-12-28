/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-try-statements */
const hosts = (host: string, allowLocalhost = false) => [
  `www.${host.toLowerCase()}`,
  host.toLowerCase(),
  ...(allowLocalhost ? [`localhost`, `127.0.0.1`] : []),
];

const allows = (host: string, request: Request, allowLocalhost = false) => {
  try {
    const { hostname } = new URL(request.url);

    return hosts(host, allowLocalhost).includes(hostname.toLowerCase());
  } catch {
    return false;
  }
};

export const TrustedHost = { allows, hosts };
