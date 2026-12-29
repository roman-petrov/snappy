/* eslint-disable functional/no-expression-statements */
import { HttpConstants } from "@snappy/core";
import { Runtime, ServerApp } from "@snappy/server-module";
import { ServerServe } from "@snappy/server/serve";

export const WidgetHostServer = () => {
  const app = ServerApp();
  const server = ServerServe.listen(Runtime(app), { hostname: HttpConstants.loopback, plain: true, port: 0 });
  const { origin } = server.url;

  const stop = async () => {
    await server.stop(true);
  };

  return { app, origin, stop };
};
