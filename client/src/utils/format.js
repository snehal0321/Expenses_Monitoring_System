const inr = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
export const money = (n) => inr.format(n || 0);

const pad = (n) => String(n).padStart(2, "0");
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const currentMonth = () => todayISO().slice(0, 7);

export const shiftMonth = (m, delta) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const monthLabel = (m) =>
  new Date(`${m}-01T12:00:00`).toLocaleString("en-IN", { month: "long", year: "numeric" });

// Transactions store calendar days at 12:00 UTC, so the ISO date is the day.
export const dayLabel = (iso) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });
