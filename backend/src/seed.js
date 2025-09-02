import "dotenv/config";
import mongoose from "mongoose";
import Product from "./models/Product.js";

await mongoose.connect(process.env.MONGO_URI);
await Product.deleteMany({});
await Product.insertMany([
  { name:"Retro Siyah", price:899, description:"UV400, polarize", image:"https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=1200" },
  { name:"Aviator Gold", price:1199, description:"Metal çerçeve", image:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200" },
  { name:"Mat Kahve", price:749, description:"Hafif kompozit", image:"https://images.unsplash.com/photo-1518419309935-1639d5fdfdd6?w=1200" }
]);
console.log("Seed ok ✅"); process.exit(0);