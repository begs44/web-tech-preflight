import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event-routes.js";
import authRoutes from "./routes/auth-routes.js";

const app = express();

app.use(cors());
app.use(express.json()); // gelen JSON gövdesini req.body'ye koyar

// Sunucu ayakta mı? Route'lardan önce tanımlı.
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    student: "2416501083",
  });
});

app.use("/auth", authRoutes);
app.use("/events", eventRoutes);

// Yukarıdaki hiçbir adres eşleşmediyse buraya düşer.
app.use((req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});

// Hata yakalayıcı: 4 parametre olduğu için Express next(err)'leri buraya gönderir.
// Kullanıcıya sadece "Server error" gider, ayrıntı terminalde kalır.
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: { message: "Server error" } });
});

export default app;
