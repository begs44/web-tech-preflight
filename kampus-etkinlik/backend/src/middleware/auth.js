import jwt from "jsonwebtoken";

function unauthorized(res) {
  return res.status(401).json({ error: { message: "Unauthorized" } });
}

// Korumalı rotalardan önce çalışır: "Bu isteği gönderen kim?"
// İstemci başlıkta gönderir: Authorization: Bearer <token>
export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return unauthorized(res);

  const token = header.slice("Bearer ".length);
  try {
    // decode değil verify: imzayı ve süreyi kontrol eder. Bozuk, sahte ya da süresi dolmuş token hata fırlatır.
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch {
    return unauthorized(res);
  }
}
