/* @vitest-environment node */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/immutable-data */
import { _, HttpConstants, HttpStatus, Json } from "@snappy/core";
import { HttpServer } from "@snappy/node";
import { ServerApp } from "@snappy/server-module";
import { TestServer, TestSocket } from "@snappy/server-module/test";
import net from "node:net";
import { describe, expect, it } from "vitest";

import { TunnelHub } from "./TunnelHub";

const key = `test-tunnel-key`;
const wsPath = `/api/tunnel`;
const idSize = 4;

const frame = (id: number, chunk: Buffer) => {
  const header = Buffer.alloc(idSize);
  header.writeUInt32BE(id);

  return Buffer.concat([header, chunk]);
};

const peer = async (url: string, localPort: number) => {
  const socket = await TestSocket.open(url);
  socket.send(Json.stringify({ key, type: `auth` }));
  socket.send(Json.stringify({ port: localPort, type: `ready` }));

  const locals = new Map<number, net.Socket>();
  const opening = new Set<number>();
  const pending = new Map<number, Buffer[]>();

  const attach = (id: number, local: net.Socket) => {
    locals.set(id, local);
    opening.delete(id);
    for (const chunk of pending.get(id) ?? []) {
      local.write(chunk);
    }
    pending.delete(id);
    local.on(`data`, (chunk: Buffer) => {
      socket.send(frame(id, chunk));
    });
    local.on(`close`, () => {
      locals.delete(id);
      socket.send(Json.stringify({ id, type: `close` }));
    });
  };

  socket.addEventListener(`message`, event => {
    const raw: unknown = event.data;
    if (typeof raw === `string`) {
      const message: unknown = Json.parse(raw);
      if (!_.isObject(message) || !(`type` in message) || message.type !== `open`) {
        return;
      }
      if (!(`id` in message) || !_.isNumber(message.id) || !(`port` in message) || !_.isNumber(message.port)) {
        return;
      }
      const { id, port } = message;
      opening.add(id);
      const local = net.connect({ host: HttpConstants.loopback, port }, () => {
        attach(id, local);
      });
      local.on(`error`, () => {
        opening.delete(id);
        pending.delete(id);
        socket.send(Json.stringify({ id, type: `close` }));
      });

      return;
    }
    const buffer = TestSocket.bytes(raw);
    if (buffer.length < idSize) {
      return;
    }
    const id = buffer.readUInt32BE(0);
    const chunk = buffer.subarray(idSize);
    const local = locals.get(id);
    if (local !== undefined) {
      local.write(chunk);

      return;
    }
    if (opening.has(id)) {
      pending.set(id, [...(pending.get(id) ?? []), chunk]);
    }
  });

  return {
    stop: () => {
      for (const local of locals.values()) {
        local.destroy();
      }
      socket.close();
    },
  };
};

describe(`proxy`, () => {
  it(`returns bad gateway when the client is offline`, async () => {
    const hub = TunnelHub({ key });
    const app = ServerApp();
    hub.register(app, wsPath);
    app.post(`/probe`, async () => hub.proxy(`/`, { json: {} }));
    const server = TestServer(app);
    const response = await fetch(`http://${HttpConstants.loopback}:${server.port}/probe`, { method: `POST` });

    expect(response.status).toBe(HttpStatus.badGateway);

    await server.close();
  });

  it(`forwards to the local server when a peer is online`, async () => {
    const local = HttpServer();
    const { port: localPort } = await local.start();
    local.on(local.respond({ body: { ok: true } }));

    const hub = TunnelHub({ key });
    const app = ServerApp();
    hub.register(app, wsPath);
    app.post(`/probe`, async () => hub.proxy(`/`, { json: { ping: true } }));
    const server = TestServer(app);
    const client = await peer(`ws://${HttpConstants.loopback}:${server.port}${wsPath}`, localPort);

    await expect
      .poll(async () => {
        const response = await fetch(`http://${HttpConstants.loopback}:${server.port}/probe`, { method: `POST` });

        return response.status;
      })
      .toBe(HttpStatus.ok);

    const response = await fetch(`http://${HttpConstants.loopback}:${server.port}/probe`, { method: `POST` });

    await expect(response.json()).resolves.toStrictEqual({ ok: true });
    expect(local.lastRequest()?.method).toBe(`POST`);

    client.stop();
    await server.close();
    await local.stop();
  });
});

describe(`register`, () => {
  it(`closes the socket when auth key is wrong`, async () => {
    const hub = TunnelHub({ key });
    const app = ServerApp();
    hub.register(app, wsPath);
    const server = TestServer(app);
    const socket = await TestSocket.open(`ws://${HttpConstants.loopback}:${server.port}${wsPath}`);

    const closed = new Promise<number>(resolve => {
      socket.addEventListener(`close`, event => resolve(event.code), { once: true });
    });
    socket.send(Json.stringify({ key: `wrong`, type: `auth` }));

    await expect(closed).resolves.toBeTypeOf(`number`);

    await server.close();
  });
});
