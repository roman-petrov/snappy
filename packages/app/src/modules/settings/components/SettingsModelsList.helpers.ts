const sameModelIds = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every(id => right.includes(id));

const saveErrorCode = (error: unknown): `lastChat` | `save` | `unknown` => {
  const message = error instanceof Error ? error.message : ``;
  if (message.includes(`unknown model`)) {
    return `unknown`;
  }
  if (message.includes(`last chat`)) {
    return `lastChat`;
  }

  return `save`;
};

const replacementModelId = (candidateIds: readonly string[], currentIds: readonly string[], id: string) =>
  candidateIds.find(name => name !== id && !currentIds.includes(name));

export { replacementModelId, sameModelIds, saveErrorCode };
