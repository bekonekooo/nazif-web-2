import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";

await mongoose.connect(process.env.MONGO_URI);
const email = process.argv[2];
if(!email){ console.log("Kullanım: node src/makeAdmin.js email"); process.exit(1); }
const u = await User.findOneAndUpdate({ email }, { isAdmin:true }, { new:true });
console.log(u ? `Admin yapıldı: ${u.email}` : "Kullanıcı bulunamadı");
process.exit(0);