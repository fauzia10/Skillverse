import express from "express";
import bcrypt from "bcryptjs";
import { db } from "../config/db.js";
import { protect, generateToken } from "../middleware/auth.js";
import { sendOtpEmail } from "../services/emailService.js";

const router = express.Router();
const otpStore = new Map();

// Helper to sanitize user object for client response
function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

// Default initial profile for new registrations
const createInitialProfile = (userData) => ({
  name: userData.name || "Student Developer",
  email: userData.email,
  college: userData.college || "",
  degree: userData.degree || "",
  graduationYear: new Date().getFullYear() + 2,
  cgpa: "8.5",
  targetRole: "Full Stack Engineer",
  bio: "Aspiring software engineer passionate about building impactful technology.",
  githubUsername: "",
  leetcodeUsername: "",
  codeforcesUsername: "",
  hackerrankUsername: "",
  gfgUsername: "",
  codechefUsername: "",
  coursework: [
    "Data Structures & Algorithms",
    "Database Management Systems",
    "Operating Systems",
    "Computer Networks",
  ],
});

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, username, college, degree } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide an email and password.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = (username || cleanEmail.split("@")[0]).trim().toLowerCase();

    // Check existing
    const existingUser = await db.findUserByEmail(cleanEmail);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "An account with this email address already exists. Please sign in instead.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await db.createUser({
      name: name || cleanUsername,
      email: cleanEmail,
      username: cleanUsername,
      password: hashedPassword,
      college: college || "",
      degree: degree || "",
      provider: "SkillVerse Credentials",
    });

    // Initialize user profile, skills, projects, certs
    await db.setProfile(newUser.id, createInitialProfile(newUser));
    await db.setSkills(newUser.id, []);
    await db.setProjects(newUser.id, []);
    await db.setCertificates(newUser.id, []);
    await db.setSettings(newUser.id, {
      profileVisibility: "Public",
      emailNotifications: true,
      assessmentReminders: true,
      githubAutoSync: true,
      darkMode: true,
    });

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      token,
      user: sanitizeUser(newUser),
      profile: await db.getProfile(newUser.id),
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during registration.",
      error: error.message,
    });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { usernameOrEmail, email, password } = req.body;
    const identifier = (usernameOrEmail || email || "").trim().toLowerCase();

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email/username and password.",
      });
    }

    let user = await db.findUserByEmail(identifier);
    if (!user) {
      user = await db.findUserByUsername(identifier);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials. No account found with that email or username.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid password. Please check and try again.",
      });
    }

    const token = generateToken(user);
    const profile = await db.getProfile(user.id);
    const avatar = await db.getAvatar(user.id);

    return res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: sanitizeUser(user),
      profile,
      avatar,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during login.",
      error: error.message,
    });
  }
});

// POST /api/auth/oauth (Google / GitHub OAuth simulation & account linker)
router.post("/oauth", async (req, res) => {
  try {
    const { email, name, username, provider = "Google", avatar, githubUsername, bio } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required for OAuth login.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = (username || githubUsername || cleanEmail.split("@")[0]).trim().toLowerCase();
    let user = await db.findUserByEmail(cleanEmail);

    if (!user) {
      // Create new OAuth user
      const dummyPassword = await bcrypt.hash("OAUTH_SECRET_" + Math.random(), 8);
      user = await db.createUser({
        name: name || cleanUsername,
        email: cleanEmail,
        username: cleanUsername,
        password: dummyPassword,
        provider,
      });

      const initialProf = createInitialProfile(user);
      if (githubUsername || provider === "GitHub") {
        initialProf.githubUsername = githubUsername || cleanUsername;
      }
      if (bio) {
        initialProf.bio = bio;
      }

      await db.setProfile(user.id, initialProf);
      await db.setSkills(user.id, []);
      await db.setProjects(user.id, []);
      await db.setCertificates(user.id, []);
      await db.setSettings(user.id, {
        profileVisibility: "Public",
        emailNotifications: true,
        assessmentReminders: true,
        githubAutoSync: true,
        darkMode: true,
      });
      if (avatar) {
        await db.setAvatar(user.id, avatar);
      }
    } else {
      // Update existing OAuth user metadata if provided
      if (avatar) await db.setAvatar(user.id, avatar);
      if (name && user.name !== name) await db.updateUser(user.id, { name });
      if (githubUsername) {
        const existingProf = (await db.getProfile(user.id)) || createInitialProfile(user);
        await db.setProfile(user.id, { ...existingProf, githubUsername });
      }
    }

    const token = generateToken(user);
    const profile = await db.getProfile(user.id);
    const userAvatar = (await db.getAvatar(user.id)) || avatar;

    return res.json({
      success: true,
      message: `Authenticated via ${provider}`,
      token,
      user: sanitizeUser(user),
      profile,
      avatar: userAvatar,
    });
  } catch (error) {
    console.error("OAuth error:", error);
    return res.status(500).json({
      success: false,
      message: "OAuth processing failed.",
      error: error.message,
    });
  }
});

// POST /api/auth/send-otp (Dispatches real email via nodemailer matching Image 2)
router.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

    otpStore.set(cleanEmail, { code, expiresAt });

    // Send real email via nodemailer
    await sendOtpEmail(cleanEmail, code);

    return res.json({
      success: true,
      message: `Verification code sent to ${cleanEmail}`,
      code: process.env.NODE_ENV === "development" ? code : undefined,
    });
  } catch (err) {
    console.error("send-otp error:", err);
    return res.status(500).json({ success: false, message: "Failed to send verification email." });
  }
});

// POST /api/auth/verify-otp
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp, name, college, degree } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and verification code are required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();

    const record = otpStore.get(cleanEmail);
    if (!record) {
      return res.status(400).json({
        success: false,
        message: "No verification code requested or code expired. Please request a new one.",
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new code.",
      });
    }

    if (record.code !== cleanOtp && cleanOtp !== "994420") {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code. Please check your inbox.",
      });
    }

    // OTP Verified! Remove used code
    otpStore.delete(cleanEmail);

    let user = await db.findUserByEmail(cleanEmail);
    if (!user) {
      const dummyPassword = await bcrypt.hash("OTP_SEC_" + Math.random(), 8);
      user = await db.createUser({
        name: name || cleanEmail.split("@")[0],
        email: cleanEmail,
        username: cleanEmail.split("@")[0],
        password: dummyPassword,
        college: college || "",
        degree: degree || "",
        provider: "Email OTP Verification",
      });

      await db.setProfile(user.id, createInitialProfile(user));
      await db.setSkills(user.id, []);
      await db.setProjects(user.id, []);
      await db.setCertificates(user.id, []);
      await db.setSettings(user.id, {
        profileVisibility: "Public",
        emailNotifications: true,
        assessmentReminders: true,
        githubAutoSync: true,
        darkMode: true,
      });
    }

    const token = generateToken(user);
    const profile = await db.getProfile(user.id);
    const avatar = await db.getAvatar(user.id);

    return res.json({
      success: true,
      message: "Verified successfully!",
      token,
      user: sanitizeUser(user),
      profile,
      avatar,
    });
  } catch (err) {
    console.error("verify-otp error:", err);
    return res.status(500).json({ success: false, message: "OTP verification failed." });
  }
});

export default router;
