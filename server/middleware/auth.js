import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required to run authentication securely.");
  return process.env.JWT_SECRET;
};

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

    const decoded = jwt.verify(token, getJwtSecret());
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

export function isOwnerAccount(user) {
  const configuredEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(configuredEmail && user?.email?.trim().toLowerCase() === configuredEmail);
}

export function requireAdmin(req, res, next) {
  // Admin access is tied to one explicitly configured, verified account.
  if (req.user && isOwnerAccount(req.user)) {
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
      role: isOwnerAccount(user) ? "admin" : "student",
    },
    getJwtSecret(),
    { expiresIn: "14d" }
  );
}
