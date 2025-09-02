import jwt from "jsonwebtoken";

export function maybeAuth(req, res, next) {
  try {
    const h = req.headers.authorization;
    const token = (h && h.split(" ")[1]) || req.cookies?.token;
    if (token) req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (_) {
    // token yoksa/yanlışsa sessiz geç
  }
  next();
}
