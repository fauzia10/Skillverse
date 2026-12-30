import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomInt } from "node:crypto";
import { db } from "../config/db.js";
import { protect, generateToken, isOwnerAccount } from "../middleware/auth.js";
import { sendOtpEmail } from "../services/emailService.js";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required to run authentication securely.");
  return process.env.JWT_SECRET;
};

const router = express.Router();
const otpStore = new Map();
const otpSendCooldowns = new Map();

// Helper to sanitize user object for client response
function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return { ...safeUser, role: isOwnerAccount(user) ? "admin" : "student" };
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
router.post("/register", (req, res) => {
  return res.status(403).json({
    success: false,
    message: "Email verification is required. Request a verification code and complete sign-up through the verification step.",
  });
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

router.get("/me", protect, async (req, res) => {
  const user = await db.findUserById(req.user.id);
  if (!user) return res.status(401).json({ success: false, message: "Account no longer exists." });
  return res.json({
    success: true,
    user: sanitizeUser(user),
    profile: await db.getProfile(user.id),
    avatar: await db.getAvatar(user.id),
  });
});

// Typed social logins are not accepted. GitHub and Google must redirect through their own login.
router.post("/oauth", (req, res) => {
  return res.status(400).json({
    success: false,
    message: "Social sign-in has to be confirmed by GitHub or Google. A typed username is not a login.",
  });
});

function frontendOrigin(req) {
  const configured = (process.env.FRONTEND_URL || "").trim();
  if (configured) {
    const url = new URL(configured);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("FRONTEND_URL must use HTTP or HTTPS.");
    }
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new Error("FRONTEND_URL must use HTTPS in production.");
    }
    return url.origin;
  }
  const protoHeader = req.headers["x-forwarded-proto"];
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader || req.protocol || "http")
    .split(",")[0]
    .trim();
  const hostHeader = req.headers["x-forwarded-host"];
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader || req.get("host") || "")
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

function providerCallbackUrl(req, provider) {
  const envName = provider === "github" ? "GITHUB_CALLBACK_URL" : "GOOGLE_CALLBACK_URL";
  const configured = (process.env[envName] || "").trim();
  if (configured) {
    const url = new URL(configured);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error(`${envName} must use HTTP or HTTPS.`);
    }
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new Error(`${envName} must use HTTPS in production.`);
    }
    return url.toString();
  }
  return `${frontendOrigin(req)}/api/auth/${provider}/callback`;
}

function redirectWithError(req, res, message) {
  const url = new URL(`${frontendOrigin(req)}/`);
  url.searchParams.set("oauth_error", message);
  return res.redirect(url.toString());
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function missingProviderPage(provider, req) {
  const label = provider === "github" ? "GitHub" : "Google";
  const idName = provider === "github" ? "GITHUB_CLIENT_ID" : "GOOGLE_CLIENT_ID";
  const secretName = provider === "github" ? "GITHUB_CLIENT_SECRET" : "GOOGLE_CLIENT_SECRET";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${label} sign-in</title>
<style>
  body { font-family: Segoe UI, sans-serif; background:#0B0F17; color:#E2E8F0; display:flex; min-height:100vh; align-items:center; justify-content:center; margin:0; padding:24px; }
  .card { max-width:520px; background:#151C2C; border:1px solid #1E293B; border-radius:16px; padding:28px; }
  a { color:#38BDF8; }
</style></head>
<body><div class="card">
  <h1>${label} sign-in is not set up</h1>
  <p>SkillVerse will not accept a typed ${label} username. Set <code>${idName}</code> and <code>${secretName}</code> in the server environment (for example, Vercel Environment Variables for the deployed app), then restart or redeploy.</p>
  <p>In the provider console, register this exact callback URL: <code>${escapeHtml(providerCallbackUrl(req, provider))}</code>.</p>
  <p><a href="/">Back to SkillVerse</a></p>
</div></body></html>`;
}

function signOAuthState(provider) {
  return jwt.sign({ purpose: `${provider}_oauth` }, getJwtSecret(), { expiresIn: "10m" });
}

function readOAuthState(state, provider) {
  const decoded = jwt.verify(state, getJwtSecret());
  if (!decoded || decoded.purpose !== `${provider}_oauth`) {
    throw new Error("Invalid sign-in state");
  }
  return decoded;
}

router.get("/providers", (req, res) => {
  return res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    googleCallbackUrl: providerCallbackUrl(req, "google"),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
  });
});

async function finishProviderLogin(req, res, user, avatar) {
  const token = generateToken(user);
  const profile = await db.getProfile(user.id);
  const safe = {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: isOwnerAccount(user) ? "admin" : "student",
    githubUsername: user.githubUsername || profile?.githubUsername || "",
    avatar: avatar || (await db.getAvatar(user.id)) || "",
    bio: profile?.bio || "",
    profile,
  };
  const url = new URL(`${frontendOrigin(req)}/`);
  url.hash = `provider=${encodeURIComponent(user.provider === "GitHub" ? "github" : "google")}&token=${encodeURIComponent(token)}&user=${encodeURIComponent(JSON.stringify(safe))}`;
  return res.redirect(url.toString());
}

async function ensureBlankPortfolio(user, extraProfile = {}) {
  const existing = await db.getProfile(user.id);
  if (!existing) {
    await db.setProfile(user.id, { ...createInitialProfile(user), ...extraProfile });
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
  } else if (Object.keys(extraProfile).length) {
    await db.setProfile(user.id, { ...existing, ...extraProfile });
  }
}

router.get("/github", (req, res) => {
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
    return res.status(503).send(missingProviderPage("github", req));
  }
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: providerCallbackUrl(req, "github"),
    scope: "read:user user:email",
    state: signOAuthState("github"),
    allow_signup: "true",
  });
  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

router.get("/github/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return redirectWithError(req, res, "GitHub did not finish sign-in. Try again.");
    }
    readOAuthState(String(state), "github");

    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "SkillVerse",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: providerCallbackUrl(req, "github"),
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return redirectWithError(req, res, "GitHub rejected this sign-in. Check the app callback URL and try again.");
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "SkillVerse",
    };
    const ghRes = await fetch("https://api.github.com/user", { headers: ghHeaders });
    const ghUser = await ghRes.json();
    if (!ghRes.ok || !ghUser?.id || !ghUser?.login) {
      return redirectWithError(req, res, "GitHub did not return a verified account.");
    }

    const emailsRes = await fetch("https://api.github.com/user/emails", { headers: ghHeaders });
    const emails = emailsRes.ok ? await emailsRes.json() : [];
    const verified = Array.isArray(emails)
      ? emails.find((item) => item.primary && item.verified) || emails.find((item) => item.verified)
      : null;
    const email = (verified?.email || ghUser.email || `${ghUser.login}@users.noreply.github.com`).toLowerCase();

    let user = await db.findUserByGithubId(ghUser.id);
    if (!user) user = await db.findUserByEmail(email);

    if (!user) {
      let username = String(ghUser.login).toLowerCase();
      const taken = await db.findUserByUsername(username);
      if (taken) username = `${username}_${ghUser.id}`;
      const dummyPassword = await bcrypt.hash(`github_${ghUser.id}_${Math.random()}`, 8);
      user = await db.createUser({
        name: ghUser.name || ghUser.login,
        email,
        username,
        password: dummyPassword,
        provider: "GitHub",
        githubId: String(ghUser.id),
        githubUsername: ghUser.login,
        isVerified: true,
      });
    } else {
      user = (await db.updateUser(user.id, {
        githubId: String(ghUser.id),
        githubUsername: ghUser.login,
        provider: user.provider || "GitHub",
        name: user.name || ghUser.name || ghUser.login,
      })) || user;
    }

    await ensureBlankPortfolio(user, {
      name: ghUser.name || user.name,
      email,
      githubUsername: ghUser.login,
      github: `https://github.com/${ghUser.login}`,
      bio: ghUser.bio || undefined,
    });
    if (ghUser.avatar_url) await db.setAvatar(user.id, ghUser.avatar_url);

    return finishProviderLogin(req, res, { ...user, provider: "GitHub", githubUsername: ghUser.login }, ghUser.avatar_url);
  } catch (error) {
    console.error("GitHub callback error:", error);
    return redirectWithError(req, res, "GitHub sign-in failed. Please try again.");
  }
});

router.get("/google", (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).send(missingProviderPage("google", req));
  }
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: providerCallbackUrl(req, "google"),
    response_type: "code",
    scope: "openid email profile",
    state: signOAuthState("google"),
    prompt: "select_account",
  });
  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get("/google/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return redirectWithError(req, res, "Google did not finish sign-in. Try again.");
    }
    readOAuthState(String(state), "google");

    const body = new URLSearchParams({
      code: String(code),
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: providerCallbackUrl(req, "google"),
      grant_type: "authorization_code",
    });
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return redirectWithError(req, res, "Google rejected this sign-in. Check the app callback URL and try again.");
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = await profileRes.json();
    if (!profileRes.ok || !googleUser?.sub || !googleUser?.email || googleUser.email_verified === false) {
      return redirectWithError(req, res, "Google did not return a verified email for this account.");
    }

    const email = String(googleUser.email).toLowerCase();
    let user = await db.findUserByGoogleId(googleUser.sub);
    if (!user) user = await db.findUserByEmail(email);

    if (!user) {
      let username = email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
      if (!username) username = `google_${googleUser.sub}`;
      const taken = await db.findUserByUsername(username);
      if (taken) username = `${username}_${String(googleUser.sub).slice(-6)}`;
      const dummyPassword = await bcrypt.hash(`google_${googleUser.sub}_${Math.random()}`, 8);
      user = await db.createUser({
        name: googleUser.name || username,
        email,
        username,
        password: dummyPassword,
        provider: "Google",
        googleId: String(googleUser.sub),
        isVerified: true,
      });
    } else {
      user = (await db.updateUser(user.id, {
        googleId: String(googleUser.sub),
        provider: user.provider || "Google",
        name: user.name || googleUser.name || user.name,
      })) || user;
    }

    await ensureBlankPortfolio(user, { name: googleUser.name || user.name, email });
    if (googleUser.picture) await db.setAvatar(user.id, googleUser.picture);

    return finishProviderLogin(
      req,
      res,
      { ...user, provider: "Google" },
      googleUser.picture
    );
  } catch (error) {
    console.error("Google callback error:", error);
    return redirectWithError(req, res, "Google sign-in failed. Please try again.");
  }
});

// POST /api/auth/send-otp (Dispatches real email via nodemailer matching Image 2)
router.post("/send-otp", async (req, res) => {
  try {
    const { email, purpose = "login" } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required." });
    }
    if (!["login", "signup"].includes(purpose)) {
      return res.status(400).json({ success: false, message: "Invalid verification request." });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    if (purpose === "signup" && await db.findUserByEmail(cleanEmail)) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please sign in instead.",
      });
    }
    const lastSentAt = otpSendCooldowns.get(cleanEmail) || 0;
    if (Date.now() - lastSentAt < 60_000) {
      return res.status(429).json({ success: false, message: "Please wait before requesting another code." });
    }
    const code = randomInt(100000, 1_000_000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

    // Send real email via nodemailer
    await sendOtpEmail(cleanEmail, code);
    otpStore.set(cleanEmail, { code, expiresAt, attempts: 0, purpose });
    otpSendCooldowns.set(cleanEmail, Date.now());

    return res.json({
      success: true,
      message: `Verification code sent to ${cleanEmail}`,
    });
  } catch (err) {
    console.error("send-otp error:", err);
    return res.status(503).json({
      success: false,
      message: err.publicMessage || "Failed to send verification email. Please try again later.",
    });
  }
});

// POST /api/auth/verify-otp
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp, name, college, degree, password, purpose = "login" } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and verification code are required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({ success: false, message: "Enter a valid email and 6-digit code." });
    }
    if (!["login", "signup"].includes(purpose)) {
      return res.status(400).json({ success: false, message: "Invalid verification request." });
    }
    if (purpose === "signup" && (!name?.trim() || !password || String(password).length < 8)) {
      return res.status(400).json({ success: false, message: "Name and a password of at least 8 characters are required." });
    }

    const record = otpStore.get(cleanEmail);
    if (!record) {
      return res.status(400).json({
        success: false,
        message: "No verification code requested or code expired. Please request a new one.",
      });
    }
    if (record.purpose && record.purpose !== purpose) {
      return res.status(400).json({
        success: false,
        message: "This code was requested for a different sign-in step. Please request a new code.",
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new code.",
      });
    }

    if (record.code !== cleanOtp) {
      record.attempts += 1;
      if (record.attempts >= 5) otpStore.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        message: record.attempts >= 5
          ? "Too many incorrect attempts. Request a new code."
          : "Invalid verification code. Please check your inbox.",
      });
    }

    const existingUser = await db.findUserByEmail(cleanEmail);
    if (purpose === "signup" && existingUser) {
      otpStore.delete(cleanEmail);
      return res.status(409).json({ success: false, message: "An account with this email already exists. Please sign in instead." });
    }

    // OTP Verified! Remove used code
    otpStore.delete(cleanEmail);

    let user = existingUser;
    if (purpose === "signup") {
      let username = cleanEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
      if (!username) username = `student_${Date.now()}`;
      if (await db.findUserByUsername(username)) username = `${username}_${Date.now().toString(36)}`;
      const hashedPassword = await bcrypt.hash(password, 10);
      user = await db.createUser({
        name: name.trim(), email: cleanEmail, username, password: hashedPassword,
        college: college || "", degree: degree || "", provider: "SkillVerse Credentials", isVerified: true,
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
    } else if (!user) {
      return res.status(401).json({ success: false, message: "No account exists for this email. Create an account first." });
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

