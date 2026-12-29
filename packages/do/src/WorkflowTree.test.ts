import { describe, expect, it } from "vitest";

import { WorkflowTree } from "./WorkflowTree";

describe(`commandOf`, () => {
  it(`builds canonical steps with parent links from the command registry`, () => {
    const command = WorkflowTree.commandOf(`ci`);

    expect(command?.name).toBe(`ci`);
    expect(command?.steps.map(({ id, parentId }) => [id, parentId])).toContainEqual([`verify`, undefined]);
    expect(command?.steps.map(({ id, parentId }) => [id, parentId])).toContainEqual([`check`, `verify`]);
  });
});
