import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const PORT = process.env.PORT || 3000;

// Önce ayarlar ve veritabanı, sonra sunucu.
try {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET tanımlı değil");
  }
  await connectDatabase();
  app.listen(PORT, () => console.log(`API: http://localhost:${PORT}`));
} catch (err) {
  console.error(`Bağlanılamadı: ${err.message}`);
  process.exit(1);
}
