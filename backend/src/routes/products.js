import { Router } from "express";
import Product from "../models/Product.js";

const router = Router();

// Liste
router.get("/", async (req, res) => {
  try {
    const items = await Product.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (e) {
    console.error("Products GET:", e.message);
    res.json([]); // hata olsa bile UI düşmesin
  }
});

// Detay
router.get("/:id", async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: "Bulunamadı" });
  res.json(p);
});

export default router;   // <<--- BU ŞART