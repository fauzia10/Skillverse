import express from "express";
import bcrypt from "bcryptjs";
import { db } from "../config/db.js";
import { protect, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// Optional protect middleware wrapper so requests with Admin PIN header can also authenticate
const adminAuth = (req, res, next) => {
  const pinHeader = req.headers["x-admin-pin"];
  const currentPin = db.getAdminPin();
  if (pinHeader && pinHeader.trim() === currentPin) {
    return next();
  }
  return protect(req, res, () => requireAdmin(req, res, next));
};

// POST /api/admin/verify-pin
// Check if an entered PIN is valid
router.post("/verify-pin", async (req, res) => {
  const { pin } = req.body;
  const currentPin = db.getAdminPin();
  if (pin && pin.trim() === currentPin) {
    await db.addAuditLog("ADMIN_PIN_VERIFIED", "Admin Master Passcode verified successfully", "MASTER_PIN");
    return res.json({
      success: true,
      message: "Admin Passcode verified.",
      authorized: true,
    });
  }
  return res.status(401).json({
    success: false,
    message: "Incorrect Admin Master Passcode.",
    authorized: false,
  });
});

// GET /api/admin/stats
// Platform aggregated stats and system metrics
router.get("/stats", adminAuth, async (req, res) => {
  try {
    const stats = await db.getPlatformStats();
    return res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/users
// Get all registered users with metadata
router.get("/users", adminAuth, async (req, res) => {
  try {
    const users = await db.getAllUsers();
    return res.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error("Admin get users error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/users
// Create new student or admin account directly
router.post("/users", adminAuth, async (req, res) => {
  try {
    const { name, email, password, role, college, degree, bio } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (await db.findUserByEmail(cleanEmail)) {
      return res.status(400).json({ success: false, message: "User with this email already exists." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password || "skillverse123", salt);

    const newUser = await db.createUser({
      name: name || cleanEmail.split("@")[0],
      email: cleanEmail,
      username: cleanEmail.split("@")[0],
      password: hashedPassword,
      role: role || "student",
      college: college || "",
      degree: degree || "",
      provider: "Admin Created",
    });

    await db.setProfile(newUser.id, {
      name: newUser.name,
      email: newUser.email,
      college: college || "",
      degree: degree || "",
      graduationYear: new Date().getFullYear() + 2,
      cgpa: "8.8",
      targetRole: "Full Stack Engineer",
      bio: bio || "SkillVerse developer profile.",
    });
    await db.setSkills(newUser.id, []);
    await db.setProjects(newUser.id, []);
    await db.setCertificates(newUser.id, []);
    await db.setSettings(newUser.id, {
      profileVisibility: "Public",
      emailNotifications: true,
      darkMode: true,
    });

    await db.addAuditLog("ADMIN_CREATED_USER", `Admin created user account ${cleanEmail}`, "ADMIN");

    return res.status(201).json({
      success: true,
      message: `User ${cleanEmail} created successfully.`,
      user: newUser,
    });
  } catch (error) {
    console.error("Admin create user error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/admin/users/:id
// Update user details, role, status
router.put("/users/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const user = await db.findUserById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const updatedUser = await db.updateUser(id, updates);
    if (updates.name || updates.bio || updates.college || updates.degree) {
      const existingProfile = (await db.getProfile(id)) || {};
      await db.setProfile(id, { ...existingProfile, ...updates });
    }

    await db.addAuditLog("USER_MODIFIED", `User ${user.email} updated by Admin`, "ADMIN");

    return res.json({
      success: true,
      message: `User ${user.email} updated successfully.`,
      user: updatedUser,
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/users/:id
// Remove user account and all connected artifacts
router.delete("/users/:id", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db.deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    return res.json({
      success: true,
      message: "User and all related portfolio data deleted successfully.",
    });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/projects
// View all global student projects
router.get("/projects", adminAuth, async (req, res) => {
  try {
    const projects = await db.getAllGlobalProjects();
    return res.json({
      success: true,
      projects,
    });
  } catch (error) {
    console.error("Admin get projects error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/projects/:userId/:projectId
router.delete("/projects/:userId/:projectId", adminAuth, async (req, res) => {
  try {
    const { userId, projectId } = req.params;
    await db.deleteProject(userId, projectId);
    await db.addAuditLog("ADMIN_PROJECT_DELETED", `Admin deleted project ${projectId} of user ${userId}`, "ADMIN");
    return res.json({ success: true, message: "Project removed by Admin." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/certificates
// View all global certificates
router.get("/certificates", adminAuth, async (req, res) => {
  try {
    const certificates = await db.getAllGlobalCertificates();
    return res.json({
      success: true,
      certificates,
    });
  } catch (error) {
    console.error("Admin get certificates error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/certificates/:userId/:certId
router.delete("/certificates/:userId/:certId", adminAuth, async (req, res) => {
  try {
    const { userId, certId } = req.params;
    await db.deleteCertificate(userId, certId);
    await db.addAuditLog("ADMIN_CERT_DELETED", `Admin deleted certificate ${certId} of user ${userId}`, "ADMIN");
    return res.json({ success: true, message: "Certificate removed by Admin." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/broadcast (publicly readable for banners)
router.get("/broadcast", async (req, res) => {
  try {
    const broadcast = await db.getBroadcast();
    return res.json({ success: true, broadcast });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/broadcast
router.post("/broadcast", adminAuth, async (req, res) => {
  try {
    const { text, type, active, link, linkText } = req.body;
    const broadcastData = active
      ? {
          text,
          type: type || "info", // "info" | "warning" | "success" | "announcement"
          active: true,
          link: link || "",
          linkText: linkText || "Learn More",
          updatedAt: new Date().toISOString(),
        }
      : null;

    await db.setBroadcast(broadcastData);
    return res.json({
      success: true,
      message: broadcastData ? "Broadcast banner published!" : "Broadcast banner cleared.",
      broadcast: broadcastData,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/logs
router.get("/logs", adminAuth, async (req, res) => {
  try {
    const logs = await db.getAuditLogs(100);
    return res.json({ success: true, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/pin
router.post("/pin", adminAuth, async (req, res) => {
  try {
    const { newPin } = req.body;
    if (!newPin || newPin.trim().length < 4) {
      return res.status(400).json({ success: false, message: "PIN must be at least 4 characters." });
    }
    await db.setAdminPin(newPin.trim());
    return res.json({ success: true, message: "Admin Master Passcode updated successfully!" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/admin/backup
router.get("/backup", adminAuth, (req, res) => {
  try {
    res.setHeader("Content-Disposition", `attachment; filename=skillverse_backup_${Date.now()}.json`);
    res.setHeader("Content-Type", "application/json");
    return res.send(JSON.stringify(db.data, null, 2));
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/seed-demo
router.post("/seed-demo", adminAuth, async (req, res) => {
  try {
    const demoUsers = [
      {
        name: "Aarav Sharma",
        email: "aarav.sharma@example.edu",
        username: "aaravsharma",
        role: "student",
        college: "Delhi Technological University",
        degree: "B.Tech Computer Science",
        bio: "Cloud & Backend Architect. Open-source enthusiast.",
        skills: [
          { name: "React", category: "Frontend", level: 90, verified: true },
          { name: "Node.js", category: "Backend", level: 85, verified: true },
          { name: "Docker", category: "DevOps", level: 78, verified: false },
        ],
        projects: [
          {
            title: "Microservices Kubernetes Cluster",
            description: "Production ready microservices template with automated CI/CD.",
            category: "DevOps & Cloud",
            techStack: ["Kubernetes", "Docker", "Node.js"],
            liveUrl: "https://example.com/demo",
          },
        ],
      },
      {
        name: "Priya Patel",
        email: "priya.patel@example.edu",
        username: "priyapatel",
        role: "student",
        college: "BITS Pilani",
        degree: "B.E. Information Systems",
        bio: "AI Researcher and Full Stack Engineer building machine learning tools.",
        skills: [
          { name: "Python", category: "AI & ML", level: 95, verified: true },
          { name: "PyTorch", category: "AI & ML", level: 88, verified: true },
          { name: "TypeScript", category: "Frontend", level: 82, verified: true },
        ],
        projects: [
          {
            title: "Autonomous Code Review Agent",
            description: "LLM powered GitHub Action that automatically detects regressions.",
            category: "Artificial Intelligence",
            techStack: ["Python", "OpenAI", "FastAPI"],
            liveUrl: "https://example.com/ai-review",
          },
        ],
      },
    ];

    for (const demo of demoUsers) {
      if (!(await db.findUserByEmail(demo.email))) {
        const salt = await bcrypt.genSalt(10);
        const pwd = await bcrypt.hash("demo1234", salt);
        const user = await db.createUser({
          name: demo.name,
          email: demo.email,
          username: demo.username,
          password: pwd,
          role: demo.role,
          college: demo.college,
          degree: demo.degree,
          provider: "Demo Seeded",
        });

        await db.setProfile(user.id, {
          name: demo.name,
          email: demo.email,
          college: demo.college,
          degree: demo.degree,
          bio: demo.bio,
          targetRole: "Software Engineer",
          graduationYear: 2026,
        });

        await db.setSkills(user.id, demo.skills);
        await db.setProjects(user.id, demo.projects);
      }
    }

    await db.addAuditLog("DEMO_SEEDED", "Admin seeded sample student records", "ADMIN");

    return res.json({
      success: true,
      message: "Sample demo students generated successfully.",
      users: await db.getAllUsers(),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
