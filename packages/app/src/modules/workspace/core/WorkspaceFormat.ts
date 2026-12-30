import { Language } from "@snappy/ui";

const price = (rubles: number) =>
  new Intl.NumberFormat(Language.locale(), { currency: `RUB`, style: `currency` }).format(rubles);

const date = (value: Date) =>
  new Intl.DateTimeFormat(Language.locale(), {
    day: `numeric`,
    hour: `2-digit`,
    minute: `2-digit`,
    month: `short`,
  }).format(value);

export const WorkspaceFormat = { date, price };
