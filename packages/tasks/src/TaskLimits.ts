const maxDepth = 8;
const maxChildren = 8;
const maxUserChildren = 32;

const delegateRefusal = (depth: number, childCount: number, userChildCount: number) => {
  if (depth >= maxDepth) {
    return `Нельзя делегировать: достигнута максимальная глубина задач.`;
  }
  if (childCount >= maxChildren) {
    return `Нельзя делегировать: у задачи слишком много дочерних задач.`;
  }
  if (userChildCount >= maxUserChildren) {
    return `Нельзя делегировать: достигнут лимит открытых дочерних задач.`;
  }

  return undefined;
};

const budgetExhausted = (spentRub: number, budgetRub: null | number) => budgetRub !== null && spentRub >= budgetRub;
const budgetExceeded = (spentRub: number, budgetRub: null | number) => budgetRub !== null && spentRub > budgetRub;

export const TaskLimits = { budgetExceeded, budgetExhausted, delegateRefusal };
