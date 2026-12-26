import { Terminal } from "@snappy/node";
import { describe, expect, it } from "vitest";

import { Layout } from "./Layout";

const styles = { border: Terminal.dim, clock: Terminal.dim, description: Terminal.dim, title: Terminal.cyan };
const widths = (lines: readonly string[]) => lines.map(line => Layout.visibleWidth(line));

const rows = [
  `┌─ ✅ ${Terminal.cyan(`Test`)}… 1s`,
  `├─ ✅ ${Terminal.cyan(`Verify`)}`,
  `│  ┌─ ✅ ${Terminal.cyan(`Check`)}… 1s`,
  `│  └─ ✅ ${Terminal.cyan(`Lint`)}… 1s`,
  `└─ ✅ ${Terminal.cyan(`Build`)}… 2s`,
];

describe(`visibleWidth`, () => {
  it(`counts wide emoji as two cells`, () => {
    expect(Layout.visibleWidth(`✅ Done`)).toBe(7);
    expect(Layout.visibleWidth(`❌ 13/16`)).toBe(8);
    expect(Layout.visibleWidth(`🛡️ Admin`)).toBe(8);
  });

  it(`counts text status symbols as one cell`, () => {
    expect(Layout.visibleWidth(`✔ Done`)).toBe(6);
    expect(Layout.visibleWidth(`✖ 13/16`)).toBe(7);
  });

  it(`ignores ANSI color sequences`, () => {
    expect(Layout.visibleWidth(Terminal.cyan(`Check`))).toBe(5);
  });
});

describe(`fit`, () => {
  it(`clips wide text without splitting graphemes`, () => {
    const text = Layout.fit(Terminal.cyan(`🧪 Check`), 6);

    expect(Layout.visibleWidth(text)).toBeLessThanOrEqual(6);
    expect(text).toContain(`…`);
  });
});

describe(`alignTail`, () => {
  it(`starts tails at the same column`, () => {
    const lines = [`┌─ ✔ Check…`, `│  ├─ ✔ Java format…`].map(base => Layout.alignTail(base, `1s`, 24));

    expect(lines.map(line => line.lastIndexOf(`1s`))).toStrictEqual([24, 24]);
    expect(new Set(widths(lines)).size).toBe(1);
  });
});

describe(`maxWidth`, () => {
  it(`measures the widest visible line`, () => {
    expect(Layout.maxWidth([`a`, Terminal.cyan(`✅ Done`), `longer`])).toBe(7);
  });
});

describe(`tree`, () => {
  it(`caps the first sibling and ends with the last`, () => {
    expect([0, 1, 2, 3].map(index => Layout.treeConnector(index, 4))).toStrictEqual([`┌`, `├`, `├`, `└`]);
    expect(Layout.treeConnector(0, 1)).toBe(`└`);
  });

  it(`continues the vertical line only below non-last siblings`, () => {
    expect(Layout.treeChildPrefix(``, `┌`)).toBe(`│  `);
    expect(Layout.treeChildPrefix(``, `├`)).toBe(`│  `);
    expect(Layout.treeChildPrefix(``, `└`)).toBe(` `.repeat(3));
    expect(Layout.treeChildPrefix(`│  `, `└`)).toBe(`│     `);
  });
});

describe(`panel`, () => {
  it(`renders header, summary, and tree inside one aligned frame`, () => {
    const lines = Layout.panel({
      clock: `0:17`,
      description: `Run tests, check, and build for production.`,
      maxWidth: 100,
      rows,
      styles,
      summary: `❌ 13/16  ████████████░░░░  81%  · 3 running · 1 failed`,
      title: `🔁 CI`,
    });

    expect(lines.length).toBeGreaterThan(rows.length + 3);
    expect(new Set(widths(lines)).size).toBe(1);
    expect(Math.max(...widths(lines))).toBeLessThanOrEqual(100);
    expect(lines[0]).toContain(`╭─`);
    expect(lines.at(-1)).toContain(`╰`);

    const divider = lines.findIndex(line => line.includes(`├──`));

    expect(divider).toBeGreaterThan(1);
    expect(lines.slice(divider + 1, -1).some(line => line.includes(`Test`))).toBe(true);
  });

  it(`wraps long descriptions and keeps the whole panel aligned`, () => {
    const lines = Layout.panel({
      clock: `1:02`,
      description: `Build site, app, admin, API server, and Android app for production.`,
      maxWidth: 70,
      rows,
      styles,
      summary: `🌓 2/5  ████████░░░░░░░░░░░░░░  40%  · 3 running`,
      title: `📦 Build`,
    });

    expect(lines.length).toBeGreaterThan(rows.length + 4);
    expect(new Set(widths(lines)).size).toBe(1);
    expect(Math.max(...widths(lines))).toBeLessThanOrEqual(70);
  });

  it(`fits narrow terminals without overflowing`, () => {
    const lines = Layout.panel({
      clock: `12:34`,
      description: `Run site, app, admin, API, and email preview in development.`,
      maxWidth: 44,
      rows,
      styles,
      summary: `✅ 10/10  ██████████████████████  100%  · 1 failed`,
      title: `🛡️ Very Long Command Name`,
    });

    expect(Math.max(...widths(lines))).toBeLessThanOrEqual(44);
    expect(new Set(widths(lines)).size).toBe(1);
  });
});
