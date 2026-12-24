import mongoose from "mongoose";

const clusterSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  // Opening amount of the cluster. Further top-ups are "credit" transactions.
  balance: { type: Number, default: 0 },
  openingMethod: { type: String, enum: ["cash", "account"], default: "account" },
  // "YYYY-MM" the cluster belongs to (legacy docs fall back to `date`).
  month: { type: String },
  date: { type: Date, default: Date.now },
  user: { type: String, required: true, index: true },
  archived: { type: Boolean, default: false },
  carriedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Cluster" },
});

export default mongoose.models.Cluster || mongoose.model("Cluster", clusterSchema);
