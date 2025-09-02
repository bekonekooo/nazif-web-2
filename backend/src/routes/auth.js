import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = Router();

const isProd = process.env.NODE_ENV === "production";
const cookieOpts = {
  httpOnly: true,
  sameSite: isProd ? "strict" : "lax",
  secure: isProd,
  maxAge: (parseInt(process.env.JWT_MAX_AGE_DAYS || "7", 10)) * 24 * 60 * 60 * 1000,
};

function sign(u) {
  return jwt.sign(
    { id: u._id.toString(), email: u.email, isAdmin: !!u.isAdmin },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || "7d" }
  );
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    let { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Zorunlu alanlar eksik" });
    }
    email = String(email).trim().toLowerCase();

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "E-posta kayıtlı" });

    const u = await User.create({ name, email, password });
    return res.json({ id: u._id, email: u.email });
  } catch (e) {
    console.error("REGISTER:", e);
    return res.status(500).json({ message: "Kayıt sırasında hata", detail: e.message });
  }
});

// LOGIN (user)
router.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body;
    email = String(email || "").trim().toLowerCase();

    const u = await User.findOne({ email });
    if (!u) return res.status(400).json({ message: "Kullanıcı yok" });

    const ok = await u.compare(password);
    if (!ok) return res.status(400).json({ message: "Şifre hatalı" });

    const token = sign(u);
    res.cookie("token", token, cookieOpts);
    return res.json({ token });
  } catch (e) {
    console.error("LOGIN:", e);
    return res.status(500).json({ message: "Giriş sırasında hata", detail: e.message });
  }
});

// LOGIN (admin)
router.post("/admin/login", async (req, res) => {
  try {
    let { email, password } = req.body;
    email = String(email || "").trim().toLowerCase();

    const u = await User.findOne({ email, isAdmin: true });
    if (!u) return res.status(400).json({ message: "Admin yok" });

    const ok = await u.compare(password);
    if (!ok) return res.status(400).json({ message: "Şifre hatalı" });

    const token = sign(u); // u.isAdmin zaten true
    res.cookie("token", token, cookieOpts);
    return res.json({ token });
  } catch (e) {
    console.error("ADMIN LOGIN:", e);
    return res.status(500).json({ message: "Admin girişi sırasında hata", detail: e.message });
  }
});

// ME (token'dan kullanıcı)
router.get("/me", auth, async (req, res) => {
  return res.json({ id: req.user.id, email: req.user.email, isAdmin: !!req.user.isAdmin });
});

// LOGOUT (cookie temizle)
router.post("/logout", (req, res) => {
  res.clearCookie("token", { ...cookieOpts, maxAge: 0 });
  return res.json({ ok: true });
});

export default router;
