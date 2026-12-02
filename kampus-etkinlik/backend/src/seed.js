import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

// Önce sil, sonra ekle: her çalıştığında 1 seed kullanıcısı ve 6 etkinlik olur.
await connectDatabase();
await Event.deleteMany({});
await User.deleteMany({}); // silinmezse ikinci çalıştırmada aynı e-posta unique hatası verir

// Seed kullanıcısının parolasının bilinmesi gerekmiyor: rastgele, veritabanında hash olarak durur.
const password = crypto.randomBytes(16).toString("hex");
const seedUser = await User.create({
  name: "Seed Kullanıcısı",
  email: "seed@kampus.local",
  passwordHash: await bcrypt.hash(password, 10),
});

// Etkinliklerin sahibi seed kullanıcısı (owner zorunlu).
const created = await Event.insertMany(
  seedEvents.map((event) => ({ ...event, owner: seedUser._id }))
);
console.log(`${created.length} etkinlik eklendi`);
await mongoose.disconnect();
