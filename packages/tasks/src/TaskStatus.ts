const terminalStatuses = new Set([`cancelled`, `done`, `failed`]);
const liveStatuses = new Set([`queued`, `running`, `waiting_human`]);
const finishStatuses = new Set([`queued`, `running`]);
const terminal = (status: string) => terminalStatuses.has(status);
const halted = (status: string) => terminal(status) || status === `paused`;
const recoverable = (status: string) => liveStatuses.has(status);
const canFinish = (status: string) => finishStatuses.has(status);
const canClarify = (status: string) => finishStatuses.has(status);
const canAnswer = (status: string) => status === `waiting_human`;

export const TaskStatus = { canAnswer, canClarify, canFinish, halted, recoverable, terminal } as const;
