import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import clusterRoutes from "./routes/clusters.js";
import transactionRoutes from "./routes/transactions.js";

dotenv.config();
for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) throw new Error(`Missing ${key} in server/.env`);
}

const app = express();
const PORT = process.env.PORT || 8080;
const origins = (
  process.env.CORS_ORIGINS || "https://expensemonitering.netlify.app,http://localhost:5173"
).split(",").map((s) => s.trim());

app.use(cors({
  origin: origins,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/clusters", clusterRoutes);
app.use("/api/transactions", transactionRoutes);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB");
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => console.error("❌ MongoDB connection failed:", err.message));
