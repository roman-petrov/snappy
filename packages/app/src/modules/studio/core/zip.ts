/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, functional/immutable-data, functional/no-expression-statements, functional/no-let, functional/no-loop-statements, no-bitwise, unicorn/filename-case, unicorn/prefer-iterator-concat */
// Minimal store-only ZIP writer (no compression, no dependencies).

export type ZipFile = { data: Uint8Array; name: string };

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xed_b8_83_20 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }

  return table;
})();

export const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xff_ff_ff_ff;
  for (const byte of bytes) {
    crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }

  return (crc ^ 0xff_ff_ff_ff) >>> 0;
};

const encoder = new TextEncoder();
const u16 = (value: number) => [value & 0xff, (value >>> 8) & 0xff];
const u32 = (value: number) => [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff];

const concat = (chunks: readonly Uint8Array[]) => {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
};

export const buildZip = (files: readonly ZipFile[]): Uint8Array => {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name.replaceAll(`\\`, `/`));
    const checksum = crc32(file.data);

    const shared = [
      ...u32(checksum),
      ...u32(file.data.length),
      ...u32(file.data.length),
      ...u16(nameBytes.length),
      ...u16(0),
    ];

    const localHeader = new Uint8Array([
      ...u32(0x04_03_4b_50),
      ...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...shared,
    ]);
    localParts.push(localHeader, nameBytes, file.data);

    const centralHeader = new Uint8Array([
      ...u32(0x02_01_4b_50),
      ...u16(20),
      ...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...shared,
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(0),
      ...u32(offset),
    ]);
    centralParts.push(centralHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + file.data.length;
  }

  const central = concat(centralParts);

  const directoryEnd = new Uint8Array([
    ...u32(0x06_05_4b_50),
    ...u16(0),
    ...u16(0),
    ...u16(files.length),
    ...u16(files.length),
    ...u32(central.length),
    ...u32(offset),
    ...u16(0),
  ]);

  return concat([...localParts, central, directoryEnd]);
};

export const zipBlob = (files: readonly ZipFile[]) =>
  new Blob([buildZip(files) as BlobPart], { type: `application/zip` });
