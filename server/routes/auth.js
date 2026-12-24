import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Login from "../models/Login.js";
import { wrap } from "../lib/http.js";

const router = Router();

router.post("/login", wrap(async (req, res) => {
  const { user, password } = req.body || {};
  if (!user || !password) {
    return res.status(400).json({ error: "User and password are required" });
  }

  const found = await Login.findOne({ user });
  let ok = false;
  if (found) {
    if (found.password.startsWith("$2")) {
      ok = await bcrypt.compare(password, found.password);
    } else if (found.password === password) {
      // Old plain-text password: accept once, then store it hashed.
      ok = true;
      found.password = await bcrypt.hash(password, 10);
      await found.save();
    }
  }
  if (!ok) return res.status(401).json({ error: "Invalid username or password" });

  const token = jwt.sign({ id: found._id, user: found.user }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
  res.json({ token, user: found.user });
}));

export default router;
