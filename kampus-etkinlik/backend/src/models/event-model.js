import mongoose from "mongoose";
import { formatDate, parseDate } from "../utils/date.js";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    category: {
      type: String,
      required: true,
      enum: ["Seminer", "Atölye", "Söyleşi", "Yarışma", "Sosyal"],
    },
    capacity: { type: Number, min: 0, default: 0 },
    // API'de "15-10-2026", veritabanında Date: tarih olarak sıralanır ve karşılaştırılır.
    date: { type: Date, required: true, set: parseDate, get: formatDate },
    time: { type: String, default: "" },
    location: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    // Etkinliği oluşturan kullanıcı; değeri token'dan gelir.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, toJSON: { getters: true }, id: false }
);

// Model adı "Event" → MongoDB'de collection adı otomatik "events" olur.
export const Event = mongoose.model("Event", eventSchema);
