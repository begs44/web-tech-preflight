import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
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

// POST /auth/login  { email, password } → { token, user }
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    // Kullanıcı yok da, parola yanlış da aynı kod ve aynı mesaj: kimin kayıtlı olduğu sızmasın.
    const invalid = () =>
      res.status(401).json({ error: { message: "Invalid email or password" } });
    if (!email || !password) return invalid();

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return invalid();
    const ok = await bcrypt.compare(String(password), user.passwordHash); // hash'ler === ile karşılaştırılmaz
    if (!ok) return invalid();

    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me  (önce auth middleware çalışır, req.user.id doludur)
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    // Token geçerli ama kullanıcı silinmiş olabilir.
    if (!user) return res.status(401).json({ error: { message: "Unauthorized" } });
    res.json(user);
  } catch (err) {
    next(err);
  }
}
