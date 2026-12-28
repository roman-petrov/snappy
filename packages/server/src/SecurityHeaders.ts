// cspell:word nosniff
/* eslint-disable functional/no-expression-statements */
import { YandexMetricaIntegration } from "@snappy/metrics";

const apply = (response: Response, production = false): Response => {
  const headers = new Headers(response.headers);
  headers.set(`Content-Security-Policy`, YandexMetricaIntegration.frameAncestors);
  headers.set(`Referrer-Policy`, `strict-origin-when-cross-origin`);
  headers.set(`X-Content-Type-Options`, `nosniff`);
  if (production) {
    headers.set(`Strict-Transport-Security`, `max-age=31536000; includeSubDomains`);
  }

  return new Response(response.body, { headers, status: response.status, statusText: response.statusText });
};

export const SecurityHeaders = { apply };
