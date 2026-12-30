export const createSearchBudget = (limit: number) => {
  let remaining = limit;

  return () => {
    if (remaining <= 0) {
      return false;
    }
    remaining -= 1;

    return true;
  };
};
