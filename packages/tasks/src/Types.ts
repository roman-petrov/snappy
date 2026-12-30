export type CreateProjectInput = { localPath: string; name: string };

export type CreateTaskInput = {
  attachments?: TaskAttachment[];
  autonomy?: TaskAutonomy;
  goal: string;
  locale?: `en` | `ru`;
  model?: string;
  models?: TaskModels;
  pluginId?: string;
  projectId?: string;
  title?: string;
};

export type ProjectDto = {
  createdAt: string;
  id: string;
  localPath: string;
  name: string;
  updatedAt: string;
  userId: string;
};

export type TaskArtifact = {
  createdAt: string;
  id: string;
  kind: string;
  metadata: Record<string, unknown>;
  mime: string;
  taskId: string;
  text: string;
  title: string;
  url: string;
};

export type TaskAttachment = {
  analysis?: string;
  artifactId?: string;
  dataUrl?: string;
  id?: string;
  mime: string;
  name: string;
  size: number;
  text?: string;
};

export type TaskAutonomy = `auto` | `collaborative` | `manual`;

export type TaskBoardCursor = { createdAt: string; id: string };

export type TaskEvent = {
  createdAt: string;
  id: string;
  payload: Record<string, unknown>;
  seq: number;
  taskId: string;
  type: string;
};

export type TaskHumanRequest = {
  answer: null | Record<string, unknown>;
  answeredAt: null | string;
  createdAt: string;
  id: string;
  kind: string;
  options: unknown[];
  question: string;
  sourceRunId: null | string;
  sourceTaskId: null | string;
  status: string;
  taskId: string;
};

export type TaskMessage = {
  attachments: unknown[];
  content: string;
  createdAt: string;
  id: string;
  role: string;
  taskId: string;
};

export type TaskModels = {
  chat?: string;
  image?: string;
  speechRecognition?: string;
  vision?: string;
  webSearch?: string;
};

export type TaskNode = {
  artifacts: TaskArtifact[];
  autonomy: TaskAutonomy;
  budgetRub: null | number;
  children: TaskNode[];
  createdAt: string;
  currentStepId: null | string;
  finishedAt: null | string;
  goal: string;
  humans: TaskHumanRequest[];
  id: string;
  messages: TaskMessage[];
  model: null | string;
  models: TaskModels;
  parentRunId: null | string;
  parentTaskId: null | string;
  pluginId: string;
  projectId: null | string;
  rootTaskId: string;
  spentRub: number;
  status: TaskStatus;
  steps: TaskStep[];
  title: string;
  updatedAt: string;
  userId: string;
  view: TaskView;
};

export type TaskStatus = `cancelled` | `done` | `failed` | `paused` | `queued` | `running` | `waiting_human`;

export type TaskStep = { detail?: string; id: string; status: TaskStepStatus; title: string };

export type TaskStepStatus = `done` | `failed` | `pending` | `running` | `skipped`;

export type TaskView = {
  data?: Record<string, unknown>;
  detail?: string;
  kind: string;
  progress?: number;
  text?: string;
  title?: string;
  url?: string;
};
