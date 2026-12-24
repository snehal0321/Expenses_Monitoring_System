import { Router } from "express";
import Cluster from "../models/Cluster.js";
import Expense from "../models/Expense.js";
import { requireAuth } from "../middleware/auth.js";
import { wrap, isId, num } from "../lib/http.js";
import { monthKeyOf, isMonth, monthStart, shiftMonth } from "../lib/dates.js";
import { summarize } from "../lib/summary.js";

const router = Router();
router.use(requireAuth);

const monthOf = (c) => c.month || monthKeyOf(c.date);

async function own(req, res) {
  if (!isId(req.params.id)) { res.status(404).json({ error: "Cluster not found" }); return null; }
  const c = await Cluster.findOne({ _id: req.params.id, user: req.user }).lean();
  if (!c) res.status(404).json({ error: "Cluster not found" });
  return c;
}

// All clusters of a month, each with its computed summary.
router.get("/", wrap(async (req, res) => {
  const { month } = req.query;
  const all = await Cluster.find({ user: req.user, archived: { $ne: true } }).sort({ _id: 1 }).lean();
  const mine = month ? all.filter((c) => monthOf(c) === month) : all;
  const txns = await Expense.find({ user: req.user, clusterId: { $in: mine.map((c) => c._id) } }).lean();
  const byCluster = new Map();
  for (const t of txns) {
    const k = String(t.clusterId);
    byCluster.set(k, [...(byCluster.get(k) || []), t]);
  }
  res.json(mine.map((c) => ({
    ...c, month: monthOf(c), summary: summarize(c, byCluster.get(String(c._id)) || []),
  })));
}));

router.post("/", wrap(async (req, res) => {
  const { title, balance = 0, openingMethod = "account", month } = req.body || {};
  const amount = num(balance);
  if (!title?.trim()) return res.status(400).json({ error: "Title is required" });
  if (Number.isNaN(amount) || amount < 0) return res.status(400).json({ error: "Balance must be 0 or more" });
  if (!["cash", "account"].includes(openingMethod)) return res.status(400).json({ error: "Invalid method" });
  const m = isMonth(month) ? month : monthKeyOf(new Date());

  const clash = (await Cluster.find({ user: req.user, archived: { $ne: true } }).lean())
    .some((c) => monthOf(c) === m && c.title.toLowerCase() === title.trim().toLowerCase());
  if (clash) return res.status(409).json({ error: `"${title.trim()}" already exists in this month` });

  const c = await Cluster.create({
    title: title.trim(), balance: amount, openingMethod, month: m, date: monthStart(m), user: req.user,
  });
  res.status(201).json(c);
}));

router.get("/:id", wrap(async (req, res) => {
  const c = await own(req, res);
  if (!c) return;
  const transactions = await Expense.find({ user: req.user, clusterId: c._id })
    .sort({ date: -1, _id: -1 }).lean();
  res.json({ cluster: { ...c, month: monthOf(c) }, summary: summarize(c, transactions), transactions });
}));

router.patch("/:id", wrap(async (req, res) => {
  const c = await own(req, res);
  if (!c) return;
  const title = req.body?.title?.trim();
  if (!title) return res.status(400).json({ error: "Title is required" });
  await Cluster.updateOne({ _id: c._id }, { title });
  await Expense.updateMany({ clusterId: c._id }, { cluster: title });
  res.json({ ok: true });
}));

// Deleting never silently loses money:
//  - empty cluster            -> deleted
//  - ?moveTo=<clusterId>      -> transactions + opening balance move there first
//  - ?force=1                 -> transactions are deleted with it
//  - otherwise                -> 409 so the app can ask what to do
router.delete("/:id", wrap(async (req, res) => {
  const c = await own(req, res);
  if (!c) return;
  const count = await Expense.countDocuments({ clusterId: c._id });
  const { moveTo, force } = req.query;

  if (count > 0 || c.balance > 0) {
    if (moveTo) {
      const target = isId(moveTo) && String(moveTo) !== String(c._id)
        ? await Cluster.findOne({ _id: moveTo, user: req.user }).lean() : null;
      if (!target) return res.status(400).json({ error: "Invalid target cluster" });
      await Expense.updateMany({ clusterId: c._id }, { clusterId: target._id, cluster: target.title });
      if (c.balance > 0) {
        await Expense.create({
          type: "credit", title: `Opening balance of ${c.title}`, amount: c.balance,
          date: new Date(), method: c.openingMethod || "account",
          clusterId: target._id, cluster: target.title, user: req.user,
        });
      }
    } else if (force === "1") {
      await Expense.deleteMany({ clusterId: c._id });
    } else {
      return res.status(409).json({ error: "Cluster has transactions", count });
    }
  }
  await Cluster.deleteOne({ _id: c._id });
  res.json({ ok: true });
}));

// Start next month's cluster with what is left (cash part stays cash).
router.post("/:id/carry", wrap(async (req, res) => {
  const c = await own(req, res);
  if (!c) return;
  const txns = await Expense.find({ clusterId: c._id }).lean();
  const s = summarize(c, txns);
  const next = shiftMonth(monthOf(c), 1);

  const exists = (await Cluster.find({ user: req.user, archived: { $ne: true } }).lean())
    .some((x) => monthOf(x) === next && x.title.toLowerCase() === c.title.toLowerCase());
  if (exists) return res.status(409).json({ error: `"${c.title}" already exists in the next month` });

  const created = await Cluster.create({
    title: c.title, balance: s.account, openingMethod: "account", month: next,
    date: monthStart(next), user: req.user, carriedFrom: c._id,
  });
  if (s.cash !== 0) {
    await Expense.create({
      type: "credit", title: "Carried forward (cash)", amount: s.cash, date: monthStart(next),
      method: "cash", clusterId: created._id, cluster: c.title, user: req.user,
    });
  }
  res.status(201).json({ ...created.toObject(), month: next });
}));

export default router;
