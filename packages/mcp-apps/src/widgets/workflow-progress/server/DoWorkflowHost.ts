/* eslint-disable functional/no-expression-statements */
import { Unicode } from "@snappy/core";
import { CommandRegistry, Runner, WorkflowProgress, WorkflowTree } from "@snappy/do";

import type { WorkflowHostApi, WorkflowRunner } from "../shared";

import { WorkflowHost } from "./WorkflowHost";

export type DoWorkflowHostConfig = { root: string };

export const DoWorkflowHost = ({ root }: DoWorkflowHostConfig): WorkflowHostApi => {
  const commands = CommandRegistry.filter(
    command => command.mcp !== false && !(`interactive` in command && command.interactive === true),
  );

  const options = commands.map(({ description, name }) => ({ description, name }));
  const progress = WorkflowProgress();

  const resolve: WorkflowRunner[`resolve`] = script => {
    const command = commands.some(item => item.name === script) ? WorkflowTree.commandOf(script) : undefined;

    return command === undefined ? { error: `Unknown command: ${script}`, ok: false } : { command, ok: true };
  };

  const run: WorkflowRunner[`run`] = async name => {
    const command = commands.find(item => item.name === name);
    if (command === undefined) {
      return { exitCode: 1, message: `Unknown command: ${name}` };
    }

    const result = await Runner.run(root, command.name, { progress, terminal: false, verbose: true });

    return { exitCode: result.exitCode, message: Unicode.stripAnsi(result.message) };
  };

  const runner: WorkflowRunner = { commands: options, resolve, run };

  return WorkflowHost({ progress, runner });
};
