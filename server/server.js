import dns from "node:dns";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, "../dist");
dotenv.config({
  path: path.join(__dirname, ".env.local"),
  override: false,
});
dotenv.config({
  path: path.join(__dirname, ".env"),
  override: false,
});
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Set a private JWT_SECRET of at least 32 characters in server/.env before starting SkillVerse.");
}

// Import Routes
import authRoutes from "./routes/auth.js";
import profileRoutes from "./routes/profile.js";
import skillRoutes from "./routes/skills.js";
import projectRoutes from "./routes/projects.js";
import certificateRoutes from "./routes/certificates.js";
import settingsRoutes from "./routes/settings.js";
import adminRoutes from "./routes/admin.js";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
import { connectDB, db } from "./config/db.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request Logger (Development)
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Root endpoint - Welcome & status page
app.get("/", (req, res) => {
  if (req.headers.accept && req.headers.accept.includes("application/json")) {
    return res.json({
      name: "SkillVerse Backend API",
      status: "online",
      version: "1.0.0",
      frontendUrl: "http://localhost:5173",
      endpoints: {
        health: "/api/health",
        auth: "/api/auth",
        profile: "/api/profile",
        skills: "/api/skills",
        projects: "/api/projects",
        certificates: "/api/certificates",
        settings: "/api/settings",
      },
    });
  }

  const frontendIndexPath = path.join(frontendDistPath, "index.html");
  if (fs.existsSync(frontendIndexPath)) {
    return res.sendFile(frontendIndexPath);
  }

  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>SkillVerse API Server</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background: #0B0F17;
          color: #E2E8F0;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          padding: 20px;
        }
        .card {
          background: #151C2C;
          border: 1px solid #1E293B;
          border-radius: 16px;
          padding: 36px;
          max-width: 520px;
          width: 100%;
          box-shadow: 0 20px 40px -15px rgba(0,0,0,0.5);
          text-align: center;
        }
        .badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 9999px;
          background: rgba(16, 185, 129, 0.15);
          color: #34D399;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 20px;
        }
        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 10px #10B981;
        }
        h1 { font-size: 24px; margin: 0 0 10px 0; color: #F8FAFC; }
        p { color: #94A3B8; font-size: 14px; line-height: 1.6; margin: 0 0 24px 0; }
        .btn-group { display: flex; flex-direction: column; gap: 10px; }
        .btn {
          display: block;
          padding: 12px 20px;
          border-radius: 10px;
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
          transition: all 0.2s ease;
        }
        .btn-primary { background: #6366F1; color: #FFFFFF; }
        .btn-primary:hover { background: #4F46E5; }
        .btn-secondary { background: #1E293B; color: #CBD5E1; border: 1px solid #334155; }
        .btn-secondary:hover { background: #334155; color: #FFFFFF; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="badge">
          <span class="dot"></span> Backend API is Running
        </div>
        <h1>SkillVerse API Server</h1>
        <p>This is the backend REST API server running on port 5000. To view the user interface and interactive portfolio app, visit the frontend server.</p>
        <div class="btn-group">
          <a class="btn btn-primary" href="http://localhost:5173" target="_blank">Open Frontend App (Port 5173) &rarr;</a>
          <a class="btn btn-secondary" href="/api/health">Check API Health (/api/health)</a>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    platform: "SkillVerse Backend REST API",
    version: "1.0.0",
    database: db.isMongoConnected ? "MongoDB Atlas (Connected)" : "Local Persistent JSON Store",
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/admin", adminRoutes);

// 404 Handler for undefined API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found.`,
  });
});

// Serve the Vite build from the same Render web service as the API.
app.use(express.static(frontendDistPath));
app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
  const frontendIndexPath = path.join(frontendDistPath, "index.html");
  if (fs.existsSync(frontendIndexPath)) {
    return res.sendFile(frontendIndexPath);
  }
  return next();
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, "0.0.0.0", async () => {
    await connectDB();
    console.log(`\n======================================================`);
    console.log(`🚀 SkillVerse Backend API is running on http://localhost:${PORT}`);
    console.log(`📡 Healthcheck: http://localhost:${PORT}/api/health`);
    console.log(`🗄️ Database: ${db.isMongoConnected ? "MongoDB Atlas (Connected)" : "Local Persistent JSON (server/data/skillverse_db.json)"}`);
    console.log(`🔒 Authentication & CRUD Endpoints ready`);
    console.log(`======================================================\n`);
  });
} else {
  await connectDB();
}

export default app;
