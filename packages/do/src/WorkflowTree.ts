import type { WorkflowCommand, WorkflowStep, WorkflowStepKind } from "./Workflow";

import { type CommandName, definitionOf } from "./CommandRegistry";

export type WorkflowNode = {
  children: readonly WorkflowNode[];
  description: string;
  interactive: boolean;
  kind: WorkflowStepKind;
  label: string;
  name: CommandName;
  parallel: boolean;
};

const nodeOf = (name: string): undefined | WorkflowNode => {
  const definition = definitionOf(name);
  if (definition === undefined) {
    return undefined;
  }
  if (`run` in definition) {
    return {
      children: [],
      description: definition.description,
      interactive: definition.interactive === true,
      kind: `leaf`,
      label: definition.label,
      name: definition.name,
      parallel: false,
    };
  }

  return {
    children: definition.children.map(nodeOf).filter((child): child is WorkflowNode => child !== undefined),
    description: definition.description,
    interactive: false,
    kind: `composite`,
    label: definition.label,
    name: definition.name,
    parallel: definition.parallel === true,
  };
};

const stepOf = (node: WorkflowNode, parentId?: string): WorkflowStep => ({
  id: node.name,
  kind: node.kind,
  label: node.label,
  ...(parentId === undefined ? undefined : { parentId }),
  status: `queued`,
});

const flatten = (node: WorkflowNode, parentId?: string): readonly WorkflowStep[] =>
  node.kind === `leaf`
    ? [stepOf(node, parentId)]
    : [stepOf(node, parentId), ...node.children.flatMap(child => flatten(child, node.name))];

const commandOf = (name: string): undefined | WorkflowCommand => {
  const node = nodeOf(name);
  if (node === undefined) {
    return undefined;
  }
  const steps = node.kind === `leaf` ? [stepOf(node)] : node.children.flatMap(child => flatten(child));

  return { description: node.description, label: node.label, name: node.name, steps };
};

export const WorkflowTree = { commandOf, nodeOf };
