import { Router } from "express";
import mongoose from "mongoose";
import Cluster from "../models/Cluster.js";
import Expense from "../models/Expense.js";
import { requireAuth } from "../middleware/auth.js";
import { wrap, isId, num } from "../lib/http.js";
import { isDay, dayToDate } from "../lib/dates.js";

const router = Router();
router.use(requireAuth);

const TYPES = ["expense", "credit", "lent", "repaid"];
const METHODS = ["cash", "account"];

// Create one transaction. `splits` lets a single payment be charged to
// several clusters (e.g. 280 from "bazar" + 161 from "personal").
router.post("/", wrap(async (req, res) => {
  const { type = "expense", title, date, method = "account", person, note, splits } = req.body || {};
  if (!TYPES.includes(type)) return res.status(400).json({ error: "Invalid type" });
  if (!title?.trim()) return res.status(400).json({ error: "Title is required" });
  if (!isDay(date)) return res.status(400).json({ error: "A valid date is required" });
  if (!METHODS.includes(method)) return res.status(400).json({ error: "Invalid payment method" });
  if ((type === "lent" || type === "repaid") && !person?.trim()) {
    return res.status(400).json({ error: "Enter who this is for" });
  }
  if (!Array.isArray(splits) || splits.length < 1 || splits.length > 6) {
    return res.status(400).json({ error: "Choose a cluster and amount" });
  }

  const merged = new Map();
  for (const s of splits) {
    const amount = num(s.amount);
    if (!isId(s.clusterId) || Number.isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: "Each part needs a cluster and an amount above 0" });
    }
    merged.set(String(s.clusterId), (merged.get(String(s.clusterId)) || 0) + amount);
  }
  const clusters = await Cluster.find({ _id: { $in: [...merged.keys()] }, user: req.user }).lean();
  if (clusters.length !== merged.size) return res.status(404).json({ error: "Cluster not found" });
  const titleOf = new Map(clusters.map((c) => [String(c._id), c.title]));

  const groupId = merged.size > 1 ? new mongoose.Types.ObjectId().toString() : undefined;
  const docs = [...merged].map(([clusterId, amount]) => ({
    type, title: title.trim(), amount: Math.round(amount * 100) / 100, date: dayToDate(date),
    method, person: person?.trim() || undefined, note: note?.trim() || undefined,
    clusterId, cluster: titleOf.get(clusterId), groupId, user: req.user,
  }));
  res.status(201).json(await Expense.insertMany(docs));
}));

// Edit. Title/date/method/person/note apply to every part of a split;
// the amount applies to this part only.
router.patch("/:id", wrap(async (req, res) => {
  const t = isId(req.params.id) ? await Expense.findOne({ _id: req.params.id, user: req.user }) : null;
  if (!t) return res.status(404).json({ error: "Transaction not found" });

  const { title, amount, date, method, person, note } = req.body || {};
  const shared = {};
  if (title !== undefined) { if (!title.trim()) return res.status(400).json({ error: "Title is required" }); shared.title = title.trim(); }
  if (date !== undefined) { if (!isDay(date)) return res.status(400).json({ error: "Invalid date" }); shared.date = dayToDate(date); }
  if (method !== undefined) { if (!METHODS.includes(method)) return res.status(400).json({ error: "Invalid method" }); shared.method = method; }
  if (person !== undefined) shared.person = person.trim();
  if (note !== undefined) shared.note = note.trim();

  if (t.groupId) await Expense.updateMany({ groupId: t.groupId, user: req.user }, shared);
  Object.assign(t, shared);
  if (amount !== undefined) {
    const a = num(amount);
    if (Number.isNaN(a) || a <= 0) return res.status(400).json({ error: "Amount must be above 0" });
    t.amount = a;
  }
  await t.save();
  res.json(t);
}));

router.delete("/:id", wrap(async (req, res) => {
  const t = isId(req.params.id) ? await Expense.findOne({ _id: req.params.id, user: req.user }) : null;
  if (!t) return res.status(404).json({ error: "Transaction not found" });
  const result = t.groupId
    ? await Expense.deleteMany({ groupId: t.groupId, user: req.user })
    : await Expense.deleteOne({ _id: t._id });
  res.json({ deleted: result.deletedCount });
}));

// Who still owes you money (across all months).
router.get("/owed", wrap(async (req, res) => {
  const rows = await Expense.find({ user: req.user, type: { $in: ["lent", "repaid"] } })
    .sort({ date: 1 }).lean();
  const people = new Map();
  for (const t of rows) {
    const key = (t.person || "").trim().toLowerCase();
    if (!key) continue;
    const p = people.get(key) || { person: t.person.trim(), lent: 0, repaid: 0 };
    p.person = t.person.trim();
    if (t.type === "lent") p.lent += t.amount; else p.repaid += t.amount;
    people.set(key, p);
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  res.json([...people.values()]
    .map((p) => ({ ...p, lent: r2(p.lent), repaid: r2(p.repaid), outstanding: r2(p.lent - p.repaid) }))
    .sort((a, b) => b.outstanding - a.outstanding));
}));

export default router;
