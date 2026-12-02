import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique: aynı e-postayla iki kayıt olmasın; lowercase + trim: "Ayse@X.com " ile "ayse@x.com" aynı sayılsın
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Düz parola hiçbir zaman yazılmaz; alan adı da içinde hash olduğunu söylüyor.
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    // res.json() kullanıcıyı JSON'a çevirirken hash ve __v silinir: register, login, /me hepsinde gizli.
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model("User", userSchema);
