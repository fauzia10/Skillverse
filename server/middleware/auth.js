import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "skillverse_jwt_secret_dev_key_2026";

export async function protect(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Authentication token required.",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db.findUserById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User associated with this token no longer exists.",
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
      role: user.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
      error: error.message,
    });
  }
}

export function requireAdmin(req, res, next) {
  const pinHeader = req.headers["x-admin-pin"];
  const currentPin = db.getAdminPin();

  // If valid Admin PIN is sent in header, authorize immediately
  if (pinHeader && pinHeader.trim() === currentPin) {
    return next();
  }

  // If user has admin role or is Fauzia (system owner)
  if (
    req.user &&
    (req.user.role === "admin" ||
      (req.user.email && req.user.email.toLowerCase().includes("fauzia")) ||
      (req.user.username && req.user.username.toLowerCase().includes("fauzia")))
  ) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Access Denied: Admin authorization required.",
  });
}

export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role || "student",
    },
    JWT_SECRET,
    { expiresIn: "14d" }
  );
}
