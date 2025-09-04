import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/admin.js";
import User from "../models/user.js";

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "1d" });

/** Unified login for Admin + User */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Try admin first
    let account = await Admin.findOne({ email });
    let role = "admin";

    // 2. If not admin, try user
    if (!account) {
      account = await User.findOne({ email });
      role = "user";
    }

    // 3. If not found at all
    if (!account) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 4. Compare password
    const ok = await bcrypt.compare(password, account.password);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 5. Sign token
    const token = signToken({ id: account._id, role });

    // 6. Return response
    return res.json({
      token,
      user: {
        id: account._id,
        name: account.name,
        email: account.email,
        role
      }
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
