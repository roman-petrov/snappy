/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

const optionalText = (value: unknown) => (typeof value === `string` ? value : undefined);

const chatAttachments = (items: readonly unknown[]) =>
  items.flatMap(item => {
    if (!(item instanceof Object)) {
      return [];
    }
    const record = item as Record<string, unknown>;
    const { artifactId, dataUrl, id, mime, name, size } = record;
    if (typeof name !== `string` || typeof mime !== `string`) {
      return [];
    }

    return [
      {
        artifactId: optionalText(artifactId),
        dataUrl: optionalText(dataUrl),
        id: optionalText(id),
        mime,
        name,
        size: typeof size === `number` ? size : 0,
      },
    ];
  });

const boundMessageId = (artifact: TaskArtifact): string | undefined => {
  const value = artifact.metadata[`messageId`];

  return typeof value === `string` && value.trim() !== `` ? value.trim() : undefined;
};

const attachmentNames = (task: TaskNode): Set<string> =>
  new Set(
    task.messages.flatMap(message => chatAttachments(message.attachments).map(item => item.name.trim().toLowerCase())),
  );

const uniqueArtifacts = (artifacts: TaskArtifact[]): TaskArtifact[] =>
  artifacts.filter((artifact, index) => artifacts.findIndex(item => item.id === artifact.id) === index);

const artifactsForMessage = (task: TaskNode, messageId: string): TaskArtifact[] =>
  uniqueArtifacts(task.artifacts).filter(
    artifact => artifact.kind !== `review` && boundMessageId(artifact) === messageId,
  );

const unboundChatArtifacts = (task: TaskNode): TaskArtifact[] => {
  const names = attachmentNames(task);
  const messageIds = new Set(task.messages.map(message => message.id));

  return uniqueArtifacts(task.artifacts).filter(artifact => {
    if (artifact.kind === `review`) {
      return false;
    }
    const bound = boundMessageId(artifact);
    if (bound !== undefined && messageIds.has(bound)) {
      return false;
    }
    if (artifact.title.trim() !== `` && names.has(artifact.title.trim().toLowerCase())) {
      return false;
    }

    return true;
  });
};

export const TaskChatData = { artifactsForMessage, chatAttachments, unboundChatArtifacts };
