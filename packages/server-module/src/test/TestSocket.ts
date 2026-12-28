/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-promise-reject */
export const TestSocket = {
  bytes: (raw: unknown) => {
    if (raw instanceof ArrayBuffer) {
      return Buffer.from(raw);
    }
    if (ArrayBuffer.isView(raw)) {
      return Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
    }

    return Buffer.from(String(raw));
  },
  open: async (url: string) => {
    const socket = new WebSocket(url);
    socket.binaryType = `arraybuffer`;
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener(`open`, () => resolve(), { once: true });
      socket.addEventListener(`error`, () => reject(new Error(`socket error`)), { once: true });
    });

    return socket;
  },
};
