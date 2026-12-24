const TZ = process.env.APP_TZ || "Asia/Kolkata";

// "YYYY-MM" for a Date, in the app's timezone (used for legacy clusters
// that only have a creation timestamp).
export const monthKeyOf = (date) =>
  new Date(date).toLocaleDateString("en-CA", { timeZone: TZ }).slice(0, 7);

export const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || "");
export const isDay = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(Date.parse(s));

// Calendar days are stored at 12:00 UTC so they never shift to another
// day in any timezone.
export const dayToDate = (s) => new Date(`${s}T12:00:00Z`);
export const monthStart = (m) => dayToDate(`${m}-01`);

export const shiftMonth = (m, delta) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
