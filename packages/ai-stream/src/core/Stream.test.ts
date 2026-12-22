// cspell:disable
import { describe, expect, it } from "vitest";

import type { Piece } from "./Types";

import { Stream } from "./Stream";

const { apply, doc, fenceOpen } = Stream;

describe(`apply`, () => {
  it(`returns empty array unchanged`, () => {
    expect(apply([])).toMatchInlineSnapshot(`[]`);
  });

  it(`opens single top-level code`, () => {
    expect(apply([{ closed: true, html: ``, lang: `js`, source: `x`, type: `code` }])).toMatchInlineSnapshot(`
      [
        {
          "closed": false,
          "html": "",
          "lang": "js",
          "source": "x",
          "type": "code",
        },
      ]
    `);
  });

  it(`opens last top-level code block`, () => {
    expect(
      apply([
        { closed: true, html: ``, lang: `js`, source: `a();`, type: `code` },
        { closed: true, html: ``, lang: `ts`, source: `const x = 1`, type: `code` },
      ]),
    ).toMatchInlineSnapshot(`
      [
        {
          "closed": true,
          "html": "",
          "lang": "js",
          "source": "a();",
          "type": "code",
        },
        {
          "closed": false,
          "html": "",
          "lang": "ts",
          "source": "const x = 1",
          "type": "code",
        },
      ]
    `);
  });

  it(`keeps last code closed when openLastCode is false`, () => {
    expect(apply([{ closed: true, html: ``, lang: `js`, source: `x`, type: `code` }], false)).toMatchInlineSnapshot(`
      [
        {
          "closed": true,
          "html": "",
          "lang": "js",
          "source": "x",
          "type": "code",
        },
      ]
    `);
  });

  it(`does not open nested code in list`, () => {
    expect(
      apply([
        {
          html: ``,
          items: [{ body: [{ closed: true, html: ``, lang: `ts`, source: `const x = 1`, type: `code` }] }],
          kind: `unordered`,
          type: `list`,
        },
        { closed: true, html: ``, lang: `js`, source: `a();`, type: `code` },
      ]),
    ).toMatchInlineSnapshot(`
      [
        {
          "html": "",
          "items": [
            {
              "body": [
                {
                  "closed": true,
                  "html": "",
                  "lang": "ts",
                  "source": "const x = 1",
                  "type": "code",
                },
              ],
            },
          ],
          "kind": "unordered",
          "type": "list",
        },
        {
          "closed": false,
          "html": "",
          "lang": "js",
          "source": "a();",
          "type": "code",
        },
      ]
    `);
  });

  it(`does not mutate input`, () => {
    const input: Piece[] = [{ closed: true, html: ``, lang: `js`, source: `x`, type: `code` }];
    const before = structuredClone(input);

    apply(input);

    expect(input).toStrictEqual(before);
  });
});

describe(`fenceOpen`, () => {
  it(`detects unclosed fence`, () => {
    expect(fenceOpen(`\`\`\`js\nx`)).toBe(true);
    expect(fenceOpen(`\`\`\`js\nx\n\`\`\``)).toBe(false);
  });

  it(`ignores inline triple backticks inside a closed fence`, () => {
    expect(fenceOpen(`\`\`\`js\ncode with \`\`\` inside\n\`\`\``)).toBe(false);
  });

  it(`treats matching tilde fences like backtick fences`, () => {
    expect(fenceOpen(`~~~\nbody`)).toBe(true);
    expect(fenceOpen(`~~~\nbody\n~~~`)).toBe(false);
  });
});

describe(`doc`, () => {
  it(`returns empty for empty pieces`, () => {
    expect(doc([])).toStrictEqual([]);
  });

  it(`merges consecutive top-level html`, () => {
    expect(
      doc([
        { html: `<p>a</p>`, type: `html` },
        { html: `<p>b</p>`, type: `html` },
      ]),
    ).toStrictEqual([{ html: `<p>a</p><p>b</p>`, kind: `html` }]);
  });

  it(`splits top-level html and code`, () => {
    expect(
      doc([
        { closed: true, html: ``, lang: `js`, source: `a();`, type: `code` },
        { html: `<p>after</p>`, type: `html` },
      ]),
    ).toStrictEqual([
      { closed: true, html: ``, kind: `code`, lang: `js`, source: `a();` },
      { html: `<p>after</p>`, kind: `html` },
    ]);
  });

  it(`emits list items with bodies`, () => {
    expect(
      doc([
        {
          html: `<ul><li>A</li><li>B</li></ul>`,
          items: [{ body: [{ html: `A`, type: `html` }] }, { body: [{ html: `B`, type: `html` }] }],
          kind: `unordered`,
          type: `list`,
        },
      ]),
    ).toStrictEqual([
      {
        list: {
          items: [{ body: [{ html: `A`, kind: `html` }] }, { body: [{ html: `B`, kind: `html` }] }],
          kind: `unordered`,
        },
        type: `list`,
      },
    ]);
  });

  it(`merges multiple html pieces in one list item body`, () => {
    expect(
      doc([
        {
          html: ``,
          items: [
            {
              body: [
                { html: `<p>one</p>`, type: `html` },
                { html: `<p>two</p>`, type: `html` },
              ],
            },
          ],
          kind: `unordered`,
          type: `list`,
        },
      ]),
    ).toStrictEqual([
      {
        list: { items: [{ body: [{ html: `<p>one</p><p>two</p>`, kind: `html` }] }], kind: `unordered` },
        type: `list`,
      },
    ]);
  });

  it(`keeps nested list items`, () => {
    expect(
      doc([
        {
          html: `<ul><li>One<ul><li><strong>nested</strong></li></ul></li></ul>`,
          items: [
            {
              body: [{ html: `One`, type: `html` }],
              children: {
                html: `<ul><li><strong>nested</strong></li></ul>`,
                items: [{ body: [{ html: `<strong>nested</strong>`, type: `html` }] }],
                kind: `unordered`,
                type: `list`,
              },
            },
          ],
          kind: `unordered`,
          type: `list`,
        },
      ]),
    ).toStrictEqual([
      {
        list: {
          items: [
            {
              body: [{ html: `One`, kind: `html` }],
              children: { items: [{ body: [{ html: `<strong>nested</strong>`, kind: `html` }] }], kind: `unordered` },
            },
          ],
          kind: `unordered`,
        },
        type: `list`,
      },
    ]);
  });

  it(`emits table cells`, () => {
    expect(
      doc([
        {
          html: `<table></table>`,
          rows: [
            [[{ html: `<p>Name</p>`, type: `html` }], [{ html: `<p>Value</p>`, type: `html` }]],
            [[{ html: `<p>Alpha</p>`, type: `html` }], [{ html: `<p>2</p>`, type: `html` }]],
          ],
          type: `table`,
        },
      ]),
    ).toStrictEqual([
      {
        table: {
          rows: [
            [{ body: [{ html: `<p>Name</p>`, kind: `html` }] }, { body: [{ html: `<p>Value</p>`, kind: `html` }] }],
            [{ body: [{ html: `<p>Alpha</p>`, kind: `html` }] }, { body: [{ html: `<p>2</p>`, kind: `html` }] }],
          ],
        },
        type: `table`,
      },
    ]);
  });

  it(`emits code leaf in table cell`, () => {
    expect(
      doc([
        {
          html: `<table></table>`,
          rows: [[[{ closed: true, html: ``, lang: `ts`, source: `x`, type: `code` }]]],
          type: `table`,
        },
      ]),
    ).toStrictEqual([
      {
        table: { rows: [[{ body: [{ closed: true, html: ``, kind: `code`, lang: `ts`, source: `x` }] }]] },
        type: `table`,
      },
    ]);
  });

  it(`orders list then trailing top-level html`, () => {
    expect(
      doc([
        {
          html: `<ul><li>item</li></ul>`,
          items: [{ body: [{ html: `item`, type: `html` }] }],
          kind: `unordered`,
          type: `list`,
        },
        { html: `<p>tail</p>`, type: `html` },
      ]),
    ).toStrictEqual([
      { list: { items: [{ body: [{ html: `item`, kind: `html` }] }], kind: `unordered` }, type: `list` },
      { html: `<p>tail</p>`, kind: `html` },
    ]);
  });
});
