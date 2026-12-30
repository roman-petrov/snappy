/* eslint-disable functional/no-try-statements */
/* eslint-disable functional/no-expression-statements */
import type { $locale } from "@snappy/ui";

export const inRussianLocale = (locale: typeof $locale, run: () => void) => {
  const previous = locale();
  try {
    locale.set(`ru`);
    run();
  } finally {
    locale.set(previous);
  }
};
