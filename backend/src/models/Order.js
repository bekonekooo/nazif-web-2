import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  name: String,
  price: Number,
  quantity: Number,
});

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
    items: [itemSchema],
    total: Number,
    status: { type: String, default: "pending" },
    buyer: { name: String, email: String, address: String },
    paytr: { merchant_oid: String, token: String, status: String, raw: Object },
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);
export default Order; // <<< ÖNEMLİ: default export