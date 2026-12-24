// One-time migration for data created by the old version.
//   node scripts/migrate.js          -> dry run (prints what would change)
//   node scripts/migrate.js --apply  -> writes the changes
// It is safe to run more than once.
import mongoose from "mongoose";
import dotenv from "dotenv";
import Cluster from "../models/Cluster.js";
import Expense from "../models/Expense.js";
import { monthKeyOf } from "../lib/dates.js";

dotenv.config();
const apply = process.argv.includes("--apply");
await mongoose.connect(process.env.MONGO_URI);

// 1. Clusters: store their month explicitly.
let clustersFixed = 0;
for (const c of await Cluster.find().lean()) {
  if (c.month) continue;
  clustersFixed++;
  if (apply) await Cluster.updateOne({ _id: c._id }, { month: monthKeyOf(c.date) });
}

// 2. Expenses: link to the cluster (same user + title + month) instead of
//    relying on the title alone.
const fresh = await Cluster.find().lean();
const monthOf = (c) => c.month || monthKeyOf(c.date);
let linked = 0;
const unmatched = [];
for (const e of await Expense.find({ clusterId: { $exists: false } }).lean()) {
  const month = new Date(e.date).toISOString().slice(0, 7);
  const match = fresh.find(
    (c) => c.user === e.user && c.title.trim() === (e.cluster || "").trim() && monthOf(c) === month
  );
  if (!match) { unmatched.push(`${e.title} (${e.cluster}, ${month})`); continue; }
  linked++;
  if (apply) {
    await Expense.updateOne({ _id: e._id }, { clusterId: match._id, type: e.type || "expense", method: e.method || "account" });
  }
}

console.log(`${apply ? "APPLIED" : "DRY RUN"}: ${clustersFixed} clusters get a month, ${linked} expenses get linked.`);
if (unmatched.length) {
  console.log(`${unmatched.length} expenses had no matching cluster for their month (left untouched):`);
  unmatched.forEach((u) => console.log("  -", u));
}
await mongoose.disconnect();
