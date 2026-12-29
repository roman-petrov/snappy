/* eslint-disable functional/no-expression-statements */
import { NoAuth, Rpc } from "@snappy/rpc/client";

import { RpcContract } from "../shared";

const origin = document.querySelector(`meta[name="mcp-apps-origin"]`)?.getAttribute(`content`) ?? undefined;

export const r = await Rpc(RpcContract, { auth: NoAuth, origin });
