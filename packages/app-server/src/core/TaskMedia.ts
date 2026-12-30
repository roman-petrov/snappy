import type { TaskNode } from "@snappy/tasks";

const prefix = `/api/task-image/`;
const raster = /^data:image\/(?<type>gif|jpeg|png|webp);base64,/u;

const format = (url: string) => {
  const match = raster.exec(url);
  if (match === null) {
    return undefined;
  }

  return url.startsWith(`/9j/`, match[0].length) ? `jpeg` : match.groups?.[`type`];
};

// Only the RPC representation uses media links. Plugins retain the original bytes for edits.
const compact = (node: TaskNode): TaskNode => {
  const shown = node.artifacts.findIndex(file => file.url === node.view.url);

  const artifacts = node.artifacts.map(file => {
    const type = format(file.url);
    if (type === undefined) {
      return file;
    }
    const url = `${prefix + node.id}/${file.id}.${type}`;

    return { ...file, mime: `image/${type}`, url };
  });

  return {
    ...node,
    artifacts,
    children: node.children.map(compact),
    view:
      node.view.url === undefined || node.view.url === ``
        ? node.view
        : { ...node.view, url: artifacts[shown]?.url ?? node.view.url },
  };
};

const optional = (node: TaskNode | undefined) => (node === undefined ? undefined : compact(node));

export const TaskMedia = { compact, format, mount: `${prefix}:task/:file`, optional };
