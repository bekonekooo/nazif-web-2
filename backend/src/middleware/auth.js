import jwt from "jsonwebtoken";
export function auth(req,res,next){
  const h = req.headers.authorization;
  const token = (h && h.split(" ")[1]) || req.cookies?.token;
  if(!token) return res.status(401).json({ message:"Yetkisiz" });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ message:"Geçersiz token" }); }
}
