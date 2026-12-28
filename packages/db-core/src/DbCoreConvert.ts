const amount = (value: null | number | string | undefined) =>
  value === null || value === undefined ? 0 : Number(value);

const first = <T>(rows: readonly T[]) => {
  const [row] = rows;
  if (row === undefined) {
    throw new Error(`Expected row`);
  }

  return row;
};

const optional = <T>(value: null | T | undefined): T | undefined => (value === null ? undefined : value);
const time = (value: Date) => value.getTime();

export const DbCoreConvert = { amount, first, optional, time };
