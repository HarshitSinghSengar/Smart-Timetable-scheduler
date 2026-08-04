// backend/routes/auth.js
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const config = require("../config");
const db = require("../models");
const User = db.User;

// register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    if(!email || !password) return res.status(400).json({ error: "email+password required" });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash, role, department });
    res.json({ id: user.id, email: user.email, name: user.name });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if(!user) return res.status(401).json({ error: "invalid" });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if(!ok) return res.status(401).json({ error: "invalid" });
    const token = jwt.sign({ id: user.id, role: user.role, department: user.department }, config.jwtSecret, { expiresIn: "8h" });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, department: user.department }});
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
