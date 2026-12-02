import bcrypt from "bcryptjs";
import { User } from "../models/user-model.js";

// POST /auth/register  { name, email, password }
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: { message: "name, email and password are required" } });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ error: { message: "Password must be at least 6 characters" } });
    }
    // Model e-postayı küçük harfe çevirip kırpıyor; aramayı da aynı biçimle yap.
    const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    const passwordHash = await bcrypt.hash(String(password), 10); // await yoksa Promise yazılır
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json(user); // toJSON passwordHash'i siler
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    next(err);
  }
}
