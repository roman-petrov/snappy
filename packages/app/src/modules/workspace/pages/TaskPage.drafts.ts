type TaskPageDrafts = Record<string, string>;

const draftKey = (userId: string, taskId: string) =>
  userId === `` || taskId === `` ? undefined : `${userId}:${taskId}`;

const withoutKey = (drafts: TaskPageDrafts, key: string): TaskPageDrafts =>
  Object.fromEntries(Object.entries(drafts).filter(([entry]) => entry !== key));

const readTaskPageDraft = (drafts: TaskPageDrafts, userId: string, taskId: string) => {
  const key = draftKey(userId, taskId);

  return key === undefined ? `` : (drafts[key] ?? ``);
};

const writeTaskPageDraft = (drafts: TaskPageDrafts, userId: string, taskId: string, draft: string): TaskPageDrafts => {
  const key = draftKey(userId, taskId);
  if (key === undefined) {
    return drafts;
  }
  if (draft === ``) {
    return withoutKey(drafts, key);
  }

  return { ...drafts, [key]: draft };
};

const clearTaskPageDraft = (drafts: TaskPageDrafts, userId: string, taskId: string) =>
  writeTaskPageDraft(drafts, userId, taskId, ``);

export const TaskPageDraft = { clearTaskPageDraft, readTaskPageDraft, writeTaskPageDraft };
