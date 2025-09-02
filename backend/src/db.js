import mongoose from "mongoose";

export async function connectDB(){
  const uri = process.env.MONGO_URI;
  if(!uri) throw new Error("MONGO_URI missing in .env");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000 // 10 sn içinde bağlanamazsa hata ver
  });
  console.log("MongoDB bağlı ✅ (Atlas)");
}
