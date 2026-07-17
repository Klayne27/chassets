// All amounts are integer centavos.
export const toInt = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? n : 0;
};

export const toIntOrNull = (v) =>
  v === null || v === undefined || v === '' ? null : toInt(v);
