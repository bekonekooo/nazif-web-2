import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./db.js";
import products from "./routes/products.js";
import authRoutes from "./routes/auth.js";
import checkoutRoutes from "./routes/checkout.js";
import orderRoutes from "./routes/orders.js";

const app = express();
const PORT = process.env.PORT || 4000;
const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: ORIGIN, credentials: true }));

app.get("/", (req, res) => {
  res.json({ ok: true, msg: "Backend çalışıyor 🎉", time: new Date().toISOString() });
});

app.use("/api/products", products);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/checkout", checkoutRoutes);

// listen yerine IIFE
(async () => {
  try {
    await connectDB();
  } catch (e) {
    console.error("DB bağlanamadı:", e.message);
  }
  app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
})();
