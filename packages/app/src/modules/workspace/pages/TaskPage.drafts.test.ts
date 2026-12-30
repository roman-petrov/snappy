/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { TaskPageDraft } from "./TaskPage.drafts";

const { clearTaskPageDraft, readTaskPageDraft, writeTaskPageDraft } = TaskPageDraft;

describe(`readTaskPageDraft`, () => {
  it(`returns the draft stored for the same user and task`, () => {
    const drafts = writeTaskPageDraft({}, `user-1`, `task-1`, `Уточни цвет`);

    expect(readTaskPageDraft(drafts, `user-1`, `task-1`)).toBe(`Уточни цвет`);
    expect(readTaskPageDraft(drafts, `user-1`, `task-2`)).toBe(``);
    expect(readTaskPageDraft(drafts, `user-2`, `task-1`)).toBe(``);
  });

  it(`ignores a draft when the user is unknown`, () => {
    const afterUnknownUser = writeTaskPageDraft({}, ``, `task-1`, `Чужой текст`);
    const afterUnknownTask = writeTaskPageDraft(afterUnknownUser, `user-1`, ``, `Без задачи`);

    expect(readTaskPageDraft(afterUnknownTask, ``, `task-1`)).toBe(``);
    expect(readTaskPageDraft(afterUnknownTask, `user-1`, ``)).toBe(``);
    expect(readTaskPageDraft(afterUnknownTask, `user-1`, `task-1`)).toBe(``);
  });
});

describe(`writeTaskPageDraft`, () => {
  it(`drops empty text instead of keeping a blank draft`, () => {
    const stored = writeTaskPageDraft({}, `user-1`, `task-1`, `Черновик`);
    const cleared = writeTaskPageDraft(stored, `user-1`, `task-1`, ``);

    expect(readTaskPageDraft(cleared, `user-1`, `task-1`)).toBe(``);
  });
});

describe(`clearTaskPageDraft`, () => {
  it(`removes the draft after send`, () => {
    const stored = writeTaskPageDraft({}, `user-1`, `task-1`, `Черновик`);
    const cleared = clearTaskPageDraft(stored, `user-1`, `task-1`);

    expect(readTaskPageDraft(cleared, `user-1`, `task-1`)).toBe(``);
  });
});
