export function admin(req,res,next){
  if(!req.user?.isAdmin) return res.status(403).json({ message:"Admin gerekli" });
  next();
}
