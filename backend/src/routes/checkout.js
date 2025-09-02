import { Router } from "express";
import crypto from "crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js"; // varsa; ürünleri DB'den okuyacağız
import { maybeAuth } from "../middleware/maybeAuth.js";

const router = Router();

/**
 * POST /api/checkout
 * Body beklenen:
 * {
 *   "buyer": { "name": "Ad Soyad", "email": "mail@ornek.com", "address": "Adres" },
 *   "items": [ { "productId": "<mongoId>", "quantity": 1 }, ... ]
 * }
 *
 * NOT: Eğer geçici olarak front'tan {name, price, quantity} gönderiyorsan
 * aşağıdaki "LEGACY" bloğu açık kalsın; ama üretimde DB'den fiyat çekilmesi şart.
 */
router.post("/", maybeAuth, async (req, res) => {
  try {
    const { buyer, items } = req.body;

    // --- 1) Basit validasyon
    if (!buyer?.email || !buyer?.address) {
      return res.status(400).json({ message: "buyer.email ve buyer.address zorunludur" });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "items zorunludur" });
    }

    // --- 2) Ürünleri DB'den çekerek güvenli toplam (TERCİH EDİLEN YOL)
    let orderItems = [];
    let total = 0;

    // items içinde productId geldiyse güvenli hesap yap
    const hasProductIds = items.every(i => i.productId);
    if (hasProductIds) {
      for (const it of items) {
        const qty = Math.max(1, parseInt(it.quantity || 1, 10));
        const p = await Product.findById(it.productId);
        if (!p) {
          return res.status(400).json({ message: `Product not found: ${it.productId}` });
        }
        orderItems.push({
          name: p.name,
          price: p.price,
          quantity: qty
        });
        total += p.price * qty;
      }
    } else {
      // --- 3) (LEGACY/FALLBACK) Frontend'ten gelen name/price ile hesap (geçici)
      // Üretimde bunu kapatmanı öneririm. Sadece ilk denemeler için bırakıldı.
      for (const it of items) {
        if (typeof it.name !== "string" || typeof it.price !== "number") {
          return res.status(400).json({ message: "items invalid format" });
        }
        const qty = Math.max(1, parseInt(it.quantity || 1, 10));
        orderItems.push({
          name: it.name,
          price: it.price,
          quantity: qty
        });
        total += it.price * qty;
      }
    }

    // --- 4) Sipariş dokümanı (guest/login ayrımı)
    const isLoggedIn = !!req.user;
    const orderDoc = {
      user: isLoggedIn ? req.user.id : null,
      items: orderItems,
      total,
      status: "pending",
      buyer: {
        name: buyer.name || "",
        email: buyer.email,
        address: buyer.address
      },
      paytr: {
        merchant_oid: null,
        token: null,
        status: "init",
        raw: null
      }
    };

    // Guest ise lookupToken üret
    if (!isLoggedIn) {
      orderDoc.lookupToken = crypto.randomBytes(24).toString("hex"); // 48 hex char
    }

    // --- 5) Kaydet
    const order = await Order.create(orderDoc);

    // --- 6) Response
    // PayTR henüz bağlanmadı; bu yüzden "mock" aşamasında orderId + lookupToken dönüyoruz
    return res.json({
      ok: true,
      orderId: order._id,
      total: order.total,
      lookupToken: order.lookupToken || null
    });
  } catch (err) {
    console.error("Checkout error:", err);
    return res.status(500).json({ message: "Checkout failed" });
  }
});

export default router;
