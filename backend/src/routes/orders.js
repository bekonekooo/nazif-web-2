import { Router } from "express";
import Order from "../models/Order.js";
import { auth } from "../middleware/auth.js";
import { admin } from "../middleware/admin.js";
import { maybeAuth } from "../middleware/maybeAuth.js";

const router = Router();

router.get("/my", auth, async (req,res)=>{
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt:-1 });
  res.json(orders);
});

router.get("/", auth, admin, async (req,res)=>{
  const orders = await Order.find().sort({ createdAt:-1 });
  res.json(orders);
});

router.put("/:id", auth, admin, async (req,res)=>{
  const { status } = req.body;
  const o = await Order.findByIdAndUpdate(req.params.id, { status }, { new:true });
  res.json(o);
});
//  { misafirler için token }

router.get("/track", async (req, res) => {
  const { oid, token } = req.query;
  if (!oid || !token) return res.status(400).json({ message: "oid and token required" });
  const order = await Order.findOne({ _id: oid, lookupToken: token });
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});


// Tek sipariş: login ise kendi siparişi, guest ise token ile
router.get("/:id", maybeAuth, async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Not found" });

  if (req.user) {
    if (order.user && order.user.toString() === req.user.id) {
      return res.json(order);
    }
    return res.status(403).json({ message: "Forbidden" });
  } else {
    const { token } = req.query;
    if (token && order.lookupToken && token === order.lookupToken) {
      return res.json(order);
    }
    return res.status(401).json({ message: "Auth required" });
  }
});

export default router;
