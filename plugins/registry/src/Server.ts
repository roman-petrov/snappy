import type { TaskServerPlugin } from "@snappy/tasks";

import coding from "@snappy/plugin-coding/server";
import general from "@snappy/plugin-general/server";
import image from "@snappy/plugin-image/server";
import { picksServer, planServer, studyServer } from "@snappy/plugin-playbooks/server";

export const ServerPlugins: readonly TaskServerPlugin[] = [
  general,
  image,
  coding,
  picksServer,
  studyServer,
  planServer,
];
