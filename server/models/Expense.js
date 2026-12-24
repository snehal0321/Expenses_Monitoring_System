import mongoose from "mongoose";

// One row per money movement ("transaction"). The collection keeps its old
// name so existing expenses continue to work.
const expenseSchema = new mongoose.Schema({
  type: { type: String, enum: ["expense", "credit", "lent", "repaid"], default: "expense" },
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true },
  method: { type: String, enum: ["cash", "account"], default: "account" },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: "Cluster", index: true },
  cluster: { type: String }, // legacy: cluster title, kept for reference
  person: { type: String, trim: true }, // for lent / repaid
  note: { type: String, trim: true },
  groupId: { type: String, index: true }, // rows of one split payment share this
  user: { type: String, required: true, index: true },
});

export default mongoose.models.Expense || mongoose.model("Expense", expenseSchema);
