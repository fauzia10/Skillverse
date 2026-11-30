import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { getOwnerAdminEmail } from "./adminOwner.js";
import {
  User,
  Profile,
  Skill,
  Project,
  Certificate,
  Setting,
  SystemConfig,
  AuditLog,
} from "../models/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_FILE = path.join(path.resolve(__dirname, "../data"), "skillverse_db.json");
const DATA_DIR = process.env.VERCEL ? "/tmp" : path.resolve(__dirname, "../data");
const DB_FILE = path.join(DATA_DIR, "skillverse_db.json");

// Ensure data directory exists
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  // Silent fallback in serverless read-only contexts
}

// Initial Database Structure
const initialData = {
  users: [],
  profiles: {},
  skills: {},
  projects: {},
  certificates: {},
  settings: {},
  avatars: {},
  broadcast: null,
  auditLogs: [],
};

class Database {
  constructor() {
    this.filePath = DB_FILE;
    this.isMongoConnected = false;
    this.data = this.loadLocal();
  }

  loadLocal() {
    try {
      let fileToRead = this.filePath;
      if (!fs.existsSync(fileToRead) && fs.existsSync(SEED_FILE)) {
        fileToRead = SEED_FILE;
      }
      if (fs.existsSync(fileToRead)) {
        const raw = fs.readFileSync(fileToRead, "utf-8");
        const parsed = JSON.parse(raw);
        return {
          ...initialData,
          ...parsed,
          broadcast: parsed.broadcast || null,
          auditLogs: parsed.auditLogs || [],
        };
      }
    } catch (err) {
      console.error("Error reading database file, initializing fresh store:", err);
    }
    const fresh = { ...initialData };
    this.saveLocal(fresh);
    return fresh;
  }

  saveLocal(data = this.data) {
    try {
      this.data = data;
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("Error saving database file:", err);
    }
  }

  // Connect to MongoDB with Graceful Fallback
  async connect(mongoUri) {
    if (!mongoUri || !mongoUri.trim()) {
      console.log(`ℹ️ [Database] MONGO_URI is not set. Running in local atomic JSON mode: ${this.filePath}`);
      this.isMongoConnected = false;
      return false;
    }

    try {
      console.log(`📡 [Database] Attempting to connect to MongoDB...`);
      await mongoose.connect(mongoUri.trim(), {
        serverSelectionTimeoutMS: 5000,
      });
      this.isMongoConnected = true;
      console.log(`🍃 [Database] MongoDB Connected Successfully!`);

      // Seed local data to MongoDB if MongoDB is empty
      await this.syncLocalToMongoIfEmpty();
      return true;
    } catch (err) {
      this.isMongoConnected = false;
      console.warn(`⚠️ [Database] MongoDB connection failed (${err.message}).`);
      console.log(`ℹ️ [Database] Gracefully falling back to local storage: ${this.filePath}`);
      return false;
    }
  }

  // Auto-seed existing local data into MongoDB when connecting for the first time
  async syncLocalToMongoIfEmpty() {
    try {
      const userCount = await User.countDocuments();
      if (userCount === 0 && this.data.users.length > 0) {
        console.log(`🔄 [Database] Migrating ${this.data.users.length} local user(s) to MongoDB...`);
        for (const u of this.data.users) {
          await User.findOneAndUpdate({ id: u.id }, u, { upsert: true });
        }
        for (const [userId, prof] of Object.entries(this.data.profiles || {})) {
          await Profile.findOneAndUpdate(
            { userId },
            { userId, ...prof, avatar: this.data.avatars?.[userId] || prof.avatar },
            { upsert: true }
          );
        }
        for (const [userId, skillList] of Object.entries(this.data.skills || {})) {
          if (Array.isArray(skillList)) {
            for (const s of skillList) {
              await Skill.findOneAndUpdate({ id: s.id }, { userId, ...s }, { upsert: true });
            }
          }
        }
        for (const [userId, projList] of Object.entries(this.data.projects || {})) {
          if (Array.isArray(projList)) {
            for (const p of projList) {
              await Project.findOneAndUpdate({ id: p.id }, { userId, ...p }, { upsert: true });
            }
          }
        }
        for (const [userId, certList] of Object.entries(this.data.certificates || {})) {
          if (Array.isArray(certList)) {
            for (const c of certList) {
              await Certificate.findOneAndUpdate({ id: c.id }, { userId, ...c }, { upsert: true });
            }
          }
        }
        for (const [userId, setts] of Object.entries(this.data.settings || {})) {
          await Setting.findOneAndUpdate({ userId }, { userId, ...setts }, { upsert: true });
        }
        await SystemConfig.findOneAndUpdate(
          { key: "global_config" },
          { key: "global_config", broadcast: this.data.broadcast },
          { upsert: true }
        );
        console.log(`✨ [Database] Local data successfully synchronized into MongoDB!`);
      }
    } catch (err) {
      console.warn("Note during MongoDB initial sync:", err.message);
    }
  }

  // ================= USERS =================
  async findUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = email.toLowerCase().trim();
    if (this.isMongoConnected) {
      try {
        const user = await User.findOne({ email: cleanEmail }).lean();
        if (user) return user;
      } catch (err) {
        console.warn("Mongo findUserByEmail fallback:", err.message);
      }
    }
    return this.data.users.find(
      (u) => (u.email || "").toLowerCase() === cleanEmail
    ) || null;
  }

  async findUserByUsername(username) {
    if (!username) return null;
    const cleanUsername = username.toLowerCase().trim();
    if (this.isMongoConnected) {
      try {
        const user = await User.findOne({ username: cleanUsername }).lean();
        if (user) return user;
      } catch (err) {
        console.warn("Mongo findUserByUsername fallback:", err.message);
      }
    }
    return this.data.users.find(
      (u) => (u.username || "").toLowerCase() === cleanUsername
    ) || null;
  }

  async findUserByGithubId(githubId) {
    if (!githubId) return null;
    const id = String(githubId);
    if (this.isMongoConnected) {
      try {
        const user = await User.findOne({ githubId: id }).lean();
        if (user) return user;
      } catch (err) {
        console.warn("Mongo findUserByGithubId fallback:", err.message);
      }
    }
    return this.data.users.find((u) => String(u.githubId || "") === id) || null;
  }

  async findUserByGoogleId(googleId) {
    if (!googleId) return null;
    const id = String(googleId);
    if (this.isMongoConnected) {
      try {
        const user = await User.findOne({ googleId: id }).lean();
        if (user) return user;
      } catch (err) {
        console.warn("Mongo findUserByGoogleId fallback:", err.message);
      }
    }
    return this.data.users.find((u) => String(u.googleId || "") === id) || null;
  }

  async findUserById(id) {
    if (!id) return null;
    if (this.isMongoConnected) {
      try {
        const user = await User.findOne({ id }).lean();
        if (user) return user;
      } catch (err) {
        console.warn("Mongo findUserById fallback:", err.message);
      }
    }
    return this.data.users.find((u) => u.id === id) || null;
  }

  async createUser(userData) {
    const user = {
      id: "usr_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      isVerified: userData.isVerified || false,
      status: "active",
      ...userData,
      // Derive the role from the designated owner identity, never request data.
      role: userData.email?.trim().toLowerCase() === getOwnerAdminEmail()
        ? "admin"
        : "student",
    };

    if (this.isMongoConnected) {
      try {
        await User.create(user);
      } catch (err) {
        console.warn("Mongo createUser error, falling back to local:", err.message);
      }
    }

    this.data.users.push(user);
    this.addAuditLog("USER_CREATED", `User ${user.email} (${user.name}) registered`, user.id);
    this.saveLocal();
    return user;
  }

  async updateUser(id, updates) {
    let updated = null;
    if (this.isMongoConnected) {
      try {
        updated = await User.findOneAndUpdate(
          { id },
          { $set: { ...updates, updatedAt: new Date().toISOString() } },
          { new: true }
        ).lean();
      } catch (err) {
        console.warn("Mongo updateUser fallback:", err.message);
      }
    }

    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = {
        ...this.data.users[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      this.saveLocal();
      if (!updated) updated = this.data.users[idx];
    }
    return updated;
  }

  async deleteUser(id) {
    const user = await this.findUserById(id);
    if (!user) return false;

    if (this.isMongoConnected) {
      try {
        await User.deleteOne({ id });
        await Profile.deleteOne({ userId: id });
        await Skill.deleteMany({ userId: id });
        await Project.deleteMany({ userId: id });
        await Certificate.deleteMany({ userId: id });
        await Setting.deleteOne({ userId: id });
      } catch (err) {
        console.warn("Mongo deleteUser fallback:", err.message);
      }
    }

    this.data.users = this.data.users.filter((u) => u.id !== id);
    delete this.data.profiles[id];
    delete this.data.skills[id];
    delete this.data.projects[id];
    delete this.data.certificates[id];
    delete this.data.settings[id];
    delete this.data.avatars[id];
    this.addAuditLog("USER_DELETED", `User ${user.email} was removed by Admin`, "ADMIN");
    this.saveLocal();
    return true;
  }

  async getAllUsers() {
    if (this.isMongoConnected) {
      try {
        const users = await User.find().lean();
        const results = [];
        for (const u of users) {
          const { password, ...safeUser } = u;
          const profile = (await Profile.findOne({ userId: u.id }).lean()) || {};
          const skillsCount = await Skill.countDocuments({ userId: u.id });
          const projectsCount = await Project.countDocuments({ userId: u.id });
          const certificatesCount = await Certificate.countDocuments({ userId: u.id });
          results.push({
            ...safeUser,
            profile,
            skillsCount,
            projectsCount,
            certificatesCount,
            avatar: profile.avatar || null,
          });
        }
        return results;
      } catch (err) {
        console.warn("Mongo getAllUsers fallback:", err.message);
      }
    }

    return this.data.users.map((u) => {
      const { password, ...safeUser } = u;
      const profile = this.data.profiles[u.id] || {};
      const skills = this.data.skills[u.id] || [];
      const projects = this.data.projects[u.id] || [];
      const certificates = this.data.certificates[u.id] || [];
      const avatar = this.data.avatars[u.id] || null;
      return {
        ...safeUser,
        profile,
        skillsCount: skills.length,
        projectsCount: projects.length,
        certificatesCount: certificates.length,
        avatar: avatar || profile.avatar || null,
      };
    });
  }

  // ================= PROFILES =================
  async getProfile(userId) {
    if (this.isMongoConnected) {
      try {
        const profile = await Profile.findOne({ userId }).lean();
        if (profile) return profile;
      } catch (err) {
        console.warn("Mongo getProfile fallback:", err.message);
      }
    }
    return this.data.profiles[userId] || null;
  }

  async setProfile(userId, profileData) {
    let saved = null;
    if (this.isMongoConnected) {
      try {
        saved = await Profile.findOneAndUpdate(
          { userId },
          { $set: { userId, ...profileData, updatedAt: new Date().toISOString() } },
          { upsert: true, new: true }
        ).lean();
      } catch (err) {
        console.warn("Mongo setProfile fallback:", err.message);
      }
    }

    this.data.profiles[userId] = {
      ...(this.data.profiles[userId] || {}),
      ...profileData,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocal();
    return saved || this.data.profiles[userId];
  }

  // ================= AVATARS =================
  async getAvatar(userId) {
    if (this.isMongoConnected) {
      try {
        const profile = await Profile.findOne({ userId }).lean();
        if (profile?.avatar) return profile.avatar;
      } catch (err) {
        console.warn("Mongo getAvatar fallback:", err.message);
      }
    }
    return this.data.avatars[userId] || this.data.profiles[userId]?.avatar || null;
  }

  async setAvatar(userId, avatarUrl) {
    if (this.isMongoConnected) {
      try {
        await Profile.findOneAndUpdate(
          { userId },
          { $set: { avatar: avatarUrl, updatedAt: new Date().toISOString() } },
          { upsert: true }
        );
      } catch (err) {
        console.warn("Mongo setAvatar fallback:", err.message);
      }
    }

    this.data.avatars[userId] = avatarUrl;
    if (this.data.profiles[userId]) {
      this.data.profiles[userId].avatar = avatarUrl;
    }
    this.saveLocal();
    return avatarUrl;
  }

  // ================= SKILLS =================
  async getSkills(userId) {
    if (this.isMongoConnected) {
      try {
        const skills = await Skill.find({ userId }).sort({ createdAt: -1 }).lean();
        if (skills) return skills;
      } catch (err) {
        console.warn("Mongo getSkills fallback:", err.message);
      }
    }
    return this.data.skills[userId] || [];
  }

  async setSkills(userId, skills) {
    if (this.isMongoConnected) {
      try {
        await Skill.deleteMany({ userId });
        if (skills && skills.length > 0) {
          await Skill.insertMany(skills.map((s) => ({ userId, ...s })));
        }
      } catch (err) {
        console.warn("Mongo setSkills fallback:", err.message);
      }
    }

    this.data.skills[userId] = skills;
    this.saveLocal();
    return skills;
  }

  async addSkill(userId, skill) {
    const newSkill = {
      id: skill.id || "sk_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...skill,
    };

    if (this.isMongoConnected) {
      try {
        await Skill.create({ userId, ...newSkill });
      } catch (err) {
        console.warn("Mongo addSkill fallback:", err.message);
      }
    }

    const userSkills = this.data.skills[userId] || [];
    this.data.skills[userId] = [newSkill, ...userSkills];
    this.saveLocal();
    return newSkill;
  }

  async updateSkill(userId, skillId, updates) {
    let updated = null;
    if (this.isMongoConnected) {
      try {
        updated = await Skill.findOneAndUpdate(
          { userId, id: skillId },
          { $set: updates },
          { new: true }
        ).lean();
      } catch (err) {
        console.warn("Mongo updateSkill fallback:", err.message);
      }
    }

    const userSkills = this.data.skills[userId] || [];
    const idx = userSkills.findIndex((s) => s.id === skillId);
    if (idx !== -1) {
      userSkills[idx] = { ...userSkills[idx], ...updates };
      this.data.skills[userId] = userSkills;
      this.saveLocal();
      if (!updated) updated = userSkills[idx];
    }
    return updated;
  }

  async deleteSkill(userId, skillId) {
    if (this.isMongoConnected) {
      try {
        await Skill.deleteOne({ userId, id: skillId });
      } catch (err) {
        console.warn("Mongo deleteSkill fallback:", err.message);
      }
    }

    const userSkills = this.data.skills[userId] || [];
    this.data.skills[userId] = userSkills.filter((s) => s.id !== skillId);
    this.saveLocal();
    return true;
  }

  // ================= PROJECTS =================
  async getProjects(userId) {
    if (this.isMongoConnected) {
      try {
        const projects = await Project.find({ userId }).sort({ createdAt: -1 }).lean();
        if (projects) return projects;
      } catch (err) {
        console.warn("Mongo getProjects fallback:", err.message);
      }
    }
    return this.data.projects[userId] || [];
  }

  async setProjects(userId, projects) {
    if (this.isMongoConnected) {
      try {
        await Project.deleteMany({ userId });
        if (projects && projects.length > 0) {
          await Project.insertMany(projects.map((p) => ({ userId, ...p })));
        }
      } catch (err) {
        console.warn("Mongo setProjects fallback:", err.message);
      }
    }

    this.data.projects[userId] = projects;
    this.saveLocal();
    return projects;
  }

  async addProject(userId, project) {
    const newProj = {
      id: project.id || "pj_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...project,
    };

    if (this.isMongoConnected) {
      try {
        await Project.create({ userId, ...newProj });
      } catch (err) {
        console.warn("Mongo addProject fallback:", err.message);
      }
    }

    const userProjects = this.data.projects[userId] || [];
    this.data.projects[userId] = [newProj, ...userProjects];
    this.saveLocal();
    return newProj;
  }

  async updateProject(userId, projectId, updates) {
    let updated = null;
    if (this.isMongoConnected) {
      try {
        updated = await Project.findOneAndUpdate(
          { userId, id: projectId },
          { $set: updates },
          { new: true }
        ).lean();
      } catch (err) {
        console.warn("Mongo updateProject fallback:", err.message);
      }
    }

    const userProjects = this.data.projects[userId] || [];
    const idx = userProjects.findIndex((p) => p.id === projectId);
    if (idx !== -1) {
      userProjects[idx] = { ...userProjects[idx], ...updates };
      this.data.projects[userId] = userProjects;
      this.saveLocal();
      if (!updated) updated = userProjects[idx];
    }
    return updated;
  }

  async deleteProject(userId, projectId) {
    if (this.isMongoConnected) {
      try {
        await Project.deleteOne({ userId, id: projectId });
      } catch (err) {
        console.warn("Mongo deleteProject fallback:", err.message);
      }
    }

    const userProjects = this.data.projects[userId] || [];
    this.data.projects[userId] = userProjects.filter((p) => p.id !== projectId);
    this.saveLocal();
    return true;
  }

  // ================= CERTIFICATES =================
  async getCertificates(userId) {
    if (this.isMongoConnected) {
      try {
        const certificates = await Certificate.find({ userId }).sort({ createdAt: -1 }).lean();
        if (certificates) return certificates;
      } catch (err) {
        console.warn("Mongo getCertificates fallback:", err.message);
      }
    }
    return this.data.certificates[userId] || [];
  }

  async setCertificates(userId, certificates) {
    if (this.isMongoConnected) {
      try {
        await Certificate.deleteMany({ userId });
        if (certificates && certificates.length > 0) {
          await Certificate.insertMany(certificates.map((c) => ({ userId, ...c })));
        }
      } catch (err) {
        console.warn("Mongo setCertificates fallback:", err.message);
      }
    }

    this.data.certificates[userId] = certificates;
    this.saveLocal();
    return certificates;
  }

  async addCertificate(userId, cert) {
    const newCert = {
      id: cert.id || "cert_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...cert,
    };

    if (this.isMongoConnected) {
      try {
        await Certificate.create({ userId, ...newCert });
      } catch (err) {
        console.warn("Mongo addCertificate fallback:", err.message);
      }
    }

    const userCerts = this.data.certificates[userId] || [];
    this.data.certificates[userId] = [newCert, ...userCerts];
    this.saveLocal();
    return newCert;
  }

  async deleteCertificate(userId, certId) {
    if (this.isMongoConnected) {
      try {
        await Certificate.deleteOne({ userId, id: certId });
      } catch (err) {
        console.warn("Mongo deleteCertificate fallback:", err.message);
      }
    }

    const userCerts = this.data.certificates[userId] || [];
    this.data.certificates[userId] = userCerts.filter((c) => c.id !== certId);
    this.saveLocal();
    return true;
  }

  // ================= SETTINGS =================
  async getSettings(userId) {
    if (this.isMongoConnected) {
      try {
        const settings = await Setting.findOne({ userId }).lean();
        if (settings) return settings;
      } catch (err) {
        console.warn("Mongo getSettings fallback:", err.message);
      }
    }
    return this.data.settings[userId] || null;
  }

  async setSettings(userId, settings) {
    let updated = null;
    if (this.isMongoConnected) {
      try {
        updated = await Setting.findOneAndUpdate(
          { userId },
          { $set: { userId, ...settings, updatedAt: new Date().toISOString() } },
          { upsert: true, new: true }
        ).lean();
      } catch (err) {
        console.warn("Mongo setSettings fallback:", err.message);
      }
    }

    this.data.settings[userId] = {
      ...(this.data.settings[userId] || {}),
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocal();
    return updated || this.data.settings[userId];
  }

  // ================= GLOBAL ADMIN HELPERS =================
  async getAllGlobalProjects() {
    if (this.isMongoConnected) {
      try {
        const projects = await Project.find().lean();
        const users = await User.find().lean();
        const userMap = new Map(users.map((u) => [u.id, u]));
        return projects.map((p) => {
          const user = userMap.get(p.userId);
          return {
            ...p,
            authorName: user?.name || "Student Developer",
            authorEmail: user?.email || "Unknown",
          };
        });
      } catch (err) {
        console.warn("Mongo getAllGlobalProjects fallback:", err.message);
      }
    }

    const all = [];
    for (const userId of Object.keys(this.data.projects)) {
      const user = this.data.users.find((u) => u.id === userId);
      const userProjects = this.data.projects[userId] || [];
      for (const p of userProjects) {
        all.push({
          ...p,
          userId,
          authorName: user?.name || "Student Developer",
          authorEmail: user?.email || "Unknown",
        });
      }
    }
    return all;
  }

  async getAllGlobalCertificates() {
    if (this.isMongoConnected) {
      try {
        const certs = await Certificate.find().lean();
        const users = await User.find().lean();
        const userMap = new Map(users.map((u) => [u.id, u]));
        return certs.map((c) => {
          const user = userMap.get(c.userId);
          return {
            ...c,
            studentName: user?.name || "Student Developer",
            studentEmail: user?.email || "Unknown",
          };
        });
      } catch (err) {
        console.warn("Mongo getAllGlobalCertificates fallback:", err.message);
      }
    }

    const all = [];
    for (const userId of Object.keys(this.data.certificates)) {
      const user = this.data.users.find((u) => u.id === userId);
      const userCerts = this.data.certificates[userId] || [];
      for (const c of userCerts) {
        all.push({
          ...c,
          userId,
          studentName: user?.name || "Student Developer",
          studentEmail: user?.email || "Unknown",
        });
      }
    }
    return all;
  }

  async getPlatformStats() {
    if (this.isMongoConnected) {
      try {
        const totalUsers = await User.countDocuments();
        const totalAdmins = await User.countDocuments({ role: "admin" });
        const totalSkills = await Skill.countDocuments();
        const totalProjects = await Project.countDocuments();
        const totalCertificates = await Certificate.countDocuments();

        return {
          databaseType: "MongoDB (Atlas)",
          totalUsers,
          totalAdmins,
          totalSkills,
          totalProjects,
          totalCertificates,
          uptimeSeconds: Math.floor(process.uptime()),
          memoryUsage: process.memoryUsage(),
          nodeVersion: process.version,
        };
      } catch (err) {
        console.warn("Mongo getPlatformStats fallback:", err.message);
      }
    }

    let totalSkills = 0;
    for (const list of Object.values(this.data.skills)) {
      totalSkills += list?.length || 0;
    }
    let totalProjects = 0;
    for (const list of Object.values(this.data.projects)) {
      totalProjects += list?.length || 0;
    }
    let totalCertificates = 0;
    for (const list of Object.values(this.data.certificates)) {
      totalCertificates += list?.length || 0;
    }

    let dbSizeBytes = 0;
    try {
      if (fs.existsSync(this.filePath)) {
        dbSizeBytes = fs.statSync(this.filePath).size;
      }
    } catch {
      dbSizeBytes = JSON.stringify(this.data).length;
    }

    return {
      databaseType: "Local Atomic JSON Store",
      totalUsers: this.data.users.length,
      totalAdmins: this.data.users.filter((u) => u.role === "admin").length,
      totalSkills,
      totalProjects,
      totalCertificates,
      dbSizeKb: (dbSizeBytes / 1024).toFixed(2),
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsage: process.memoryUsage(),
      nodeVersion: process.version,
    };
  }

  // ================= BROADCAST =================
  async getBroadcast() {
    if (this.isMongoConnected) {
      try {
        const config = await SystemConfig.findOne({ key: "global_config" }).lean();
        if (config) return config.broadcast || null;
      } catch (err) {
        console.warn("Mongo getBroadcast fallback:", err.message);
      }
    }
    return this.data.broadcast || null;
  }

  async setBroadcast(broadcastData) {
    if (this.isMongoConnected) {
      try {
        await SystemConfig.findOneAndUpdate(
          { key: "global_config" },
          { $set: { broadcast: broadcastData } },
          { upsert: true }
        );
      } catch (err) {
        console.warn("Mongo setBroadcast fallback:", err.message);
      }
    }

    this.data.broadcast = broadcastData;
    this.addAuditLog(
      "BROADCAST_UPDATE",
      broadcastData ? `Banner updated: "${broadcastData.text}"` : "Banner cleared",
      "ADMIN"
    );
    this.saveLocal();
    return this.data.broadcast;
  }

  // ================= AUDIT LOGS =================
  async getAuditLogs(limit = 50) {
    if (this.isMongoConnected) {
      try {
        const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();
        if (logs && logs.length > 0) return logs;
      } catch (err) {
        console.warn("Mongo getAuditLogs fallback:", err.message);
      }
    }
    const logs = this.data.auditLogs || [];
    return logs.slice(-limit).reverse();
  }

  async addAuditLog(action, details, actor = "SYSTEM") {
    const log = {
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
      timestamp: new Date().toISOString(),
      action,
      details,
      actor,
    };

    if (this.isMongoConnected) {
      try {
        await AuditLog.create(log);
      } catch (err) {
        // Silent fallback
      }
    }

    if (!this.data.auditLogs) this.data.auditLogs = [];
    this.data.auditLogs.push(log);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs = this.data.auditLogs.slice(-200);
    }
    this.saveLocal();
    return log;
  }
}

export const db = new Database();
export const connectDB = async (uri = process.env.MONGO_URI) => {
  return await db.connect(uri);
};
