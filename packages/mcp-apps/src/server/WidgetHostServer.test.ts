/* @vitest-environment node */

import { Rpc } from "@snappy/rpc/contract";
import { Rpc as RpcServer } from "@snappy/rpc/server";
import { TestSocket } from "@snappy/server-module/test";
import { describe, expect, it } from "vitest";

import { WidgetHostServer } from "./WidgetHostServer";

const { bytes, open } = TestSocket;
const { define, scope: createScope } = Rpc;
const { mount } = RpcServer;

describe(`WidgetHostServer`, () => {
  it(`serves rpc over websocket`, async () => {
    const asText = (raw: unknown) => bytes(raw).toString(`utf8`);
    const recordOf = (value: unknown) => (value instanceof Object && !Array.isArray(value) ? value : undefined);

    const request = async (socket: WebSocket, message: { id: string; path: string }) => {
      const pending = new Promise<unknown>((resolve, reject) => {
        const onMessage = (event: Event) => {
          if (!(event instanceof MessageEvent)) {
            return;
          }

          const parsed: unknown = JSON.parse(asText(event.data));
          const data = recordOf(parsed);
          if (data === undefined || !(`id` in data) || data.id !== message.id) {
            return;
          }

          socket.removeEventListener(`message`, onMessage);
          if (`ok` in data && data.ok === true && `data` in data) {
            resolve(data.data);
          } else {
            reject(new Error(`rpc failed`));
          }
        };
        socket.addEventListener(`message`, onMessage);
      });
      socket.send(JSON.stringify(message));

      return pending;
    };

    const { app, origin, stop } = WidgetHostServer();
    const scope = createScope(() => ({ local: true as const }));
    const value = scope.query(() => 42);
    const contract = define<{ demo: { rpc: { value: typeof value } } }>()({ path: `/rpc` });

    mount(app, contract, {
      context: () => ({ local: true as const }),
      modules: { demo: { rpc: { value } } },
      userId: () => `widget`,
    });

    const socket = await open(`${origin.replace(`http`, `ws`)}/rpc`);

    await expect(request(socket, { id: `1`, path: `demo.value` })).resolves.toBe(42);

    socket.close();
    await stop();
  });
});
