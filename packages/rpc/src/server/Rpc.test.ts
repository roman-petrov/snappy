/* @vitest-environment node */

/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable @typescript-eslint/require-await */
import { ServerApp } from "@snappy/server-module";
import { TestServer, TestSocket } from "@snappy/server-module/test";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { Rpc as Contract } from "../contract/Rpc";
import { Protocol } from "../Protocol";
import { Rpc } from "./Rpc";

const { mount } = Rpc;

type Context = { id: string | undefined };

const scope = Contract.scope(({ id }: Context) => (id === undefined ? undefined : { id }));

const listen = async (configure: (app: ServerApp) => Promise<void> | void) => {
  const app = ServerApp();
  await configure(app);
  const { close, port } = TestServer(app);

  return { close, port };
};

const connect = async (port: number, path: string) => TestSocket.open(`ws://127.0.0.1:${port}${path}`);
const asText = (raw: unknown) => TestSocket.bytes(raw).toString(`utf8`);

const request = async (socket: WebSocket, message: { id: string; input?: unknown; path: string }) => {
  const pending = new Promise<unknown>((resolve, reject) => {
    const onMessage = (event: Event) => {
      const wire = Protocol.parse(asText((event as MessageEvent).data));
      if (wire === undefined || !(`ok` in wire) || wire.id !== message.id) {
        return;
      }
      socket.removeEventListener(`message`, onMessage);
      if (wire.ok) {
        resolve(wire.data);
      } else {
        reject(Object.assign(new Error(wire.error.code), wire.error));
      }
    };
    socket.addEventListener(`message`, onMessage);
  });
  socket.send(Protocol.stringify(message));

  return pending;
};

const nextEvent = async (socket: WebSocket) =>
  new Promise<{ data: unknown; path: string; seq: number }>((resolve, reject) => {
    const onMessage = (event: Event) => {
      const wire = Protocol.parse(asText((event as MessageEvent).data));
      if (wire === undefined || !(`type` in wire)) {
        return;
      }
      socket.removeEventListener(`message`, onMessage);
      resolve({ data: wire.data, path: wire.path, seq: wire.seq });
    };
    socket.addEventListener(`message`, onMessage);
    socket.addEventListener(`error`, () => reject(new Error(`socket error`)), { once: true });
  });

describe(`mount`, () => {
  it(`answers query mut auth input and unknown path`, async () => {
    const root = {
      rpc: {
        boom: scope.query(async () => {
          throw new Error(`boom`);
        }),
        bump: scope.mut(async ({ id }) => id),
        echo: scope.query(z.object({ n: z.number() }), async ({ input }) => input.n),
        read: scope.query(async ({ id }) => id),
      },
    };

    const contract = Contract.define<{ root: typeof root }>()({ path: `/rpc` });

    const { close, port } = await listen(async appInstance =>
      mount(appInstance, contract, {
        context: (): Context => ({ id: `1` }),
        modules: { root },
        userId: ({ id }) => id,
      }),
    );

    const socket = await connect(port, `/rpc`);

    await expect(request(socket, { id: `1`, path: `root.read` })).resolves.toBe(`1`);
    await expect(request(socket, { id: `2`, input: { n: 3 }, path: `root.echo` })).resolves.toBe(3);
    await expect(request(socket, { id: `3`, path: `root.bump` })).resolves.toBe(`1`);

    await expect(request(socket, { id: `4`, input: { n: `x` }, path: `root.echo` })).rejects.toMatchObject({
      code: `BAD_REQUEST`,
    });
    await expect(request(socket, { id: `5`, path: `root.boom` })).rejects.toMatchObject({ code: `INTERNAL` });
    await expect(request(socket, { id: `6`, path: `missing` })).rejects.toMatchObject({ code: `BAD_REQUEST` });

    socket.close();
    await close();
  });

  it(`rejects when connection context has no user`, async () => {
    const root = { rpc: { read: scope.query(async ({ id }) => id) } };
    const contract = Contract.define<{ root: typeof root }>()({ path: `/rpc` });

    const { close, port } = await listen(async appInstance =>
      mount(appInstance, contract, {
        context: (): Context => ({ id: undefined }),
        modules: { root },
        userId: ({ id }) => id,
      }),
    );

    const socket = await connect(port, `/rpc`);

    await expect(request(socket, { id: `1`, path: `root.read` })).rejects.toMatchObject({ code: `UNAUTHORIZED` });

    socket.close();
    await close();
  });

  it(`rejects when connection context is undefined`, async () => {
    const root = { rpc: { read: scope.query(async ({ id }) => id) } };
    const contract = Contract.define<{ root: typeof root }>()({ path: `/rpc` });

    const { close, port } = await listen(async appInstance =>
      mount(appInstance, contract, { context: () => undefined, modules: { root }, userId: ({ id }) => id }),
    );

    const socket = await connect(port, `/rpc`);

    await expect(request(socket, { id: `1`, path: `root.read` })).rejects.toMatchObject({ code: `UNAUTHORIZED` });

    socket.close();
    await close();
  });

  it(`pushes live mut results`, async () => {
    const root = { rpc: { bump: scope.mut(async ({ id }) => `${id}-x`) } };
    const contract = Contract.define<{ root: typeof root }>()({ path: `/rpc` });

    const { close, port } = await listen(async appInstance =>
      mount(appInstance, contract, {
        context: (): Context => ({ id: `1` }),
        modules: { root },
        userId: ({ id }) => id,
      }),
    );

    const socket = await connect(port, `/rpc`);
    const event = nextEvent(socket);

    await expect(request(socket, { id: `1`, path: `root.bump` })).resolves.toBe(`1-x`);
    await expect(event).resolves.toMatchObject({ data: `1-x`, path: `root.bump` });

    socket.close();
    await close();
  });

  it(`builds context once per connection`, async () => {
    const root = { rpc: { read: scope.query(async ({ id }) => id) } };
    const contract = Contract.define<{ root: typeof root }>()({ path: `/rpc` });
    let builds = 0;

    const { close, port } = await listen(async appInstance =>
      mount(appInstance, contract, {
        context: (): Context => {
          builds += 1;

          return { id: `1` };
        },
        modules: { root },
        userId: ({ id }) => id,
      }),
    );

    const socket = await connect(port, `/rpc`);

    await expect(request(socket, { id: `1`, path: `root.read` })).resolves.toBe(`1`);
    await expect(request(socket, { id: `2`, path: `root.read` })).resolves.toBe(`1`);
    await expect(request(socket, { id: `3`, path: `root.read` })).resolves.toBe(`1`);

    expect(builds).toBe(1);

    socket.close();
    await close();
  });
});
