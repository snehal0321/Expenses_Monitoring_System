import mongoose from "mongoose";

// Express 4 does not forward errors thrown in async handlers; this does.
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const isId = (v) => mongoose.isValidObjectId(v);

// Parse a money amount, rounded to 2 decimals. Returns NaN when invalid.
export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};
