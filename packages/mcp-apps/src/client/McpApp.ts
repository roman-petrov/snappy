/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-promise-reject */
import { ThemeVar } from "@snappy/browser";
import { _ } from "@snappy/core";
import { Theme } from "@snappy/ui-core";

type ContainerDimensions = { height?: number; maxHeight?: number };

type HostContext = {
  containerDimensions?: ContainerDimensions;
  styles?: { variables?: Record<string, string | undefined> };
  theme?: string;
};

type InitializeResult = { hostContext?: HostContext };

type JsonRpcError = { message?: string };

type JsonRpcMessage = { error?: JsonRpcError; id?: number; method?: string; params?: unknown; result?: unknown };

type Waiter = { reject: (error: Error) => void; resolve: (value: unknown) => void };

const McpApp = ({ onHostContext }: { onHostContext?: (context: HostContext) => void } = {}) => {
  const pending = new Map<number, Waiter>();
  const listeners = new Map<string, ((parameters: unknown) => void)[]>();
  const protocolVersion = `2026-01-26`;
  let nextId = 1;
  let ready = false;
  let pendingSize: undefined | { height: number; width: number };

  const asRecord = (value: unknown): Record<string, unknown> | undefined =>
    value !== null && _.isObject(value) ? (value as Record<string, unknown>) : undefined;

  const post = (message: Record<string, unknown>) => {
    window.parent.postMessage(message, `*`);
  };

  const request = async (method: string, parameters: unknown) =>
    new Promise<unknown>((resolve, reject) => {
      const id = nextId;
      nextId += 1;
      pending.set(id, { reject, resolve });
      post({ id, jsonrpc: `2.0`, method, params: parameters });
    });

  const notify = (method: string, parameters: unknown = {}) => {
    post({ jsonrpc: `2.0`, method, params: parameters });
  };

  const on = (method: string, listener: (parameters: unknown) => void) => {
    const current = listeners.get(method) ?? [];
    listeners.set(method, [...current, listener]);

    return () => {
      listeners.set(
        method,
        (listeners.get(method) ?? []).filter(item => item !== listener),
      );
    };
  };

  const applyHostContext = (context: HostContext | undefined) => {
    if (context === undefined) {
      return;
    }

    const { styles, theme: hostTheme } = context;
    const theme = Theme.resolve(hostTheme === `dark` || hostTheme === `light` ? hostTheme : undefined);
    if (theme !== undefined) {
      document.documentElement.dataset[`theme`] = theme;
    }

    const variables = styles?.variables;
    if (variables !== undefined) {
      for (const [key, value] of _.entries(variables)) {
        if (value !== undefined) {
          ThemeVar.write(key, value);
        }
      }
    }

    onHostContext?.(context);
  };

  const onMessage = (event: MessageEvent<unknown>) => {
    const data = asRecord(event.data) as JsonRpcMessage | undefined;
    if (data === undefined) {
      return;
    }

    if (data.id !== undefined && data.method === undefined) {
      const waiter = pending.get(data.id);
      if (waiter === undefined) {
        return;
      }
      pending.delete(data.id);
      if (data.error === undefined) {
        waiter.resolve(data.result);
      } else {
        waiter.reject(new Error(data.error.message ?? `MCP App request failed.`));
      }

      return;
    }

    if (data.method === `ui/resource-teardown` && data.id !== undefined) {
      post({ id: data.id, jsonrpc: `2.0`, result: {} });
    }

    if (data.method === undefined) {
      return;
    }

    for (const listener of listeners.get(data.method) ?? []) {
      listener(data.params);
    }
  };

  const reportSize = (size: { height: number; width: number }) => {
    pendingSize = size;
    if (!ready) {
      return;
    }

    notify(`ui/notifications/size-changed`, { height: Math.ceil(size.height), width: Math.ceil(size.width) });
  };

  const connect = async () => {
    window.addEventListener(`message`, onMessage);
    const result = (await _.attemptAsync(async () =>
      request(`ui/initialize`, {
        appCapabilities: { availableDisplayModes: [`inline`, `fullscreen`] },
        appInfo: { name: `Snappy widgets`, version: `0.0.0` },
        protocolVersion,
      }),
    )) as InitializeResult | undefined;
    if (result !== undefined) {
      applyHostContext(result.hostContext);
    }
    notify(`ui/notifications/initialized`);
    ready = true;
    if (pendingSize !== undefined) {
      reportSize(pendingSize);
    }
  };

  const disconnect = () => {
    window.removeEventListener(`message`, onMessage);
    pending.clear();
    listeners.clear();
    ready = false;
    pendingSize = undefined;
  };

  return { applyHostContext, connect, disconnect, on, reportSize };
};

export type { HostContext };

export { McpApp };
