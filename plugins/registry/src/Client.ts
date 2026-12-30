import type { TaskClientPluginLoader } from "@snappy/sdk/contract";

export const ClientPluginLoaders: Record<string, TaskClientPluginLoader> = {
  coding: async () => (await import(`@snappy/plugin-coding/client`)).default,
  general: async () => (await import(`@snappy/plugin-general/client`)).default,
  image: async () => (await import(`@snappy/plugin-image/client`)).default,
  picks: async () => (await import(`@snappy/plugin-playbooks/client`)).picksClient,
  plan: async () => (await import(`@snappy/plugin-playbooks/client`)).planClient,
  study: async () => (await import(`@snappy/plugin-playbooks/client`)).studyClient,
};
