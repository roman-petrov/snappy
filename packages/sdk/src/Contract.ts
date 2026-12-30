import type { TaskNode, TaskPluginManifest, TaskServerPlugin } from "@snappy/tasks";
import type { ComponentType } from "react";

export type * from "@snappy/tasks";

export type PluginBoardProps = { task: TaskNode; variant?: `active` | `history` };

export type PluginCardProps = PluginBoardProps & {
  onOpen: () => void;
  onOpenTask: (task: TaskNode) => void;
  onStop: () => void;
  projectName?: string;
};

export type PluginComposerProps = {
  onCreateProject: (input: { localPath: string; name: string }) => Promise<PluginProject>;
  onInsertDraft?: (text: string) => void;
  onProjectChange: (projectId: string | undefined) => void;
  projectId?: string;
  projects: readonly PluginProject[];
  standalone?: boolean;
};

export type PluginDetailProps = {
  onOpenTask?: (taskId: string) => void;
  onUseArtifact?: (id: string) => void;
  selectedStepId?: string;
  task: TaskNode;
};

export type PluginProject = { id: string; localPath: string; name: string };

export type TaskClientPlugin = {
  boardImage?: (task: TaskNode) => undefined | { url: string };
  boardView?: ComponentType<PluginBoardProps>;
  cardView?: ComponentType<PluginCardProps>;
  composer?: ComponentType<PluginComposerProps>;
  detailView?: ComponentType<PluginDetailProps>;
  flowView?: ComponentType<PluginDetailProps>;
  icon?: ComponentType<{ size?: number }>;
  manifest: TaskPluginManifest;
  shortName?: string | { en: string; ru: string };
};

export type TaskClientPluginLoader = () => Promise<TaskClientPlugin>;

export const defineManifest = (manifest: TaskPluginManifest): TaskPluginManifest => manifest;

export const defineServerPlugin = (plugin: TaskServerPlugin): TaskServerPlugin => plugin;

export const defineClientPlugin = (plugin: TaskClientPlugin): TaskClientPlugin => plugin;
