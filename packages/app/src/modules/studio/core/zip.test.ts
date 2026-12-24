/* eslint-disable unicorn/filename-case */
import { describe, expect, it } from "vitest";

import { buildZip, crc32 } from "./zip";

describe(`crc32`, () => {
  it(`matches known checksum`, () => {
    expect(crc32(new TextEncoder().encode(`123456789`))).toBe(0xcb_f4_39_26);
  });
});

describe(`buildZip`, () => {
  it(`writes local headers, central directory and end record`, () => {
    const bytes = buildZip([
      { data: new TextEncoder().encode(`hello`), name: `folder/hello.txt` },
      { data: new Uint8Array([1, 2, 3]), name: `image.bin` },
    ]);

    const view = new DataView(bytes.buffer);

    expect(view.getUint32(0, true)).toBe(0x04_03_4b_50);

    // End of central directory is the last 22 bytes and reports 2 entries.
    const end = bytes.length - 22;

    expect(view.getUint32(end, true)).toBe(0x06_05_4b_50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    expect(new TextDecoder().decode(bytes)).toContain(`folder/hello.txt`);
    expect(new TextDecoder().decode(bytes)).toContain(`image.bin`);
  });
});
