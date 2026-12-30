import type { TaskNode, TaskStep } from "@snappy/tasks";

export const CurrentTaskStep = (task: TaskNode): TaskStep | undefined =>
  task.steps.find(step => step.id === task.currentStepId && step.status === `running`) ??
  task.steps.find(step => step.status === `running`) ??
  task.steps.find(step => step.id === task.currentStepId);
