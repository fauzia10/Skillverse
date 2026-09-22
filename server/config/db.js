import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../data");
const DB_FILE = path.join(DATA_DIR, "skillverse_db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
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
};

class Database {
  constructor() {
    this.filePath = DB_FILE;
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf-8");
        return { ...initialData, ...JSON.parse(raw) };
      }
    } catch (err) {
      console.error("Error reading database file, initializing fresh store:", err);
    }
    const fresh = { ...initialData };
    this.save(fresh);
    return fresh;
  }

  save(data = this.data) {
    try {
      this.data = data;
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("Error saving database file:", err);
    }
  }

  // USERS
  findUserByEmail(email) {
    if (!email) return null;
    return this.data.users.find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase()
    );
  }

  findUserByUsername(username) {
    if (!username) return null;
    return this.data.users.find(
      (u) => (u.username || "").toLowerCase() === username.toLowerCase()
    );
  }

  findUserById(id) {
    return this.data.users.find((u) => u.id === id);
  }

  createUser(userData) {
    const user = {
      id: "usr_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      ...userData,
    };
    this.data.users.push(user);
    this.save();
    return user;
  }

  updateUser(id, updates) {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.data.users[idx] = { ...this.data.users[idx], ...updates, updatedAt: new Date().toISOString() };
    this.save();
    return this.data.users[idx];
  }

  // PROFILES
  getProfile(userId) {
    return this.data.profiles[userId] || null;
  }

  setProfile(userId, profileData) {
    this.data.profiles[userId] = {
      ...(this.data.profiles[userId] || {}),
      ...profileData,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.profiles[userId];
  }

  // AVATARS
  getAvatar(userId) {
    return this.data.avatars[userId] || null;
  }

  setAvatar(userId, avatarUrl) {
    this.data.avatars[userId] = avatarUrl;
    this.save();
    return avatarUrl;
  }

  // SKILLS
  getSkills(userId) {
    return this.data.skills[userId] || [];
  }

  setSkills(userId, skills) {
    this.data.skills[userId] = skills;
    this.save();
    return skills;
  }

  addSkill(userId, skill) {
    const userSkills = this.data.skills[userId] || [];
    const newSkill = {
      id: skill.id || "sk_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...skill,
    };
    this.data.skills[userId] = [newSkill, ...userSkills];
    this.save();
    return newSkill;
  }

  updateSkill(userId, skillId, updates) {
    const userSkills = this.data.skills[userId] || [];
    const idx = userSkills.findIndex((s) => s.id === skillId);
    if (idx === -1) return null;
    userSkills[idx] = { ...userSkills[idx], ...updates };
    this.data.skills[userId] = userSkills;
    this.save();
    return userSkills[idx];
  }

  deleteSkill(userId, skillId) {
    const userSkills = this.data.skills[userId] || [];
    this.data.skills[userId] = userSkills.filter((s) => s.id !== skillId);
    this.save();
    return true;
  }

  // PROJECTS
  getProjects(userId) {
    return this.data.projects[userId] || [];
  }

  setProjects(userId, projects) {
    this.data.projects[userId] = projects;
    this.save();
    return projects;
  }

  addProject(userId, project) {
    const userProjects = this.data.projects[userId] || [];
    const newProj = {
      id: project.id || "pj_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...project,
    };
    this.data.projects[userId] = [newProj, ...userProjects];
    this.save();
    return newProj;
  }

  updateProject(userId, projectId, updates) {
    const userProjects = this.data.projects[userId] || [];
    const idx = userProjects.findIndex((p) => p.id === projectId);
    if (idx === -1) return null;
    userProjects[idx] = { ...userProjects[idx], ...updates };
    this.data.projects[userId] = userProjects;
    this.save();
    return userProjects[idx];
  }

  deleteProject(userId, projectId) {
    const userProjects = this.data.projects[userId] || [];
    this.data.projects[userId] = userProjects.filter((p) => p.id !== projectId);
    this.save();
    return true;
  }

  // CERTIFICATES
  getCertificates(userId) {
    return this.data.certificates[userId] || [];
  }

  setCertificates(userId, certificates) {
    this.data.certificates[userId] = certificates;
    this.save();
    return certificates;
  }

  addCertificate(userId, cert) {
    const userCerts = this.data.certificates[userId] || [];
    const newCert = {
      id: cert.id || "cert_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
      createdAt: new Date().toISOString(),
      ...cert,
    };
    this.data.certificates[userId] = [newCert, ...userCerts];
    this.save();
    return newCert;
  }

  deleteCertificate(userId, certId) {
    const userCerts = this.data.certificates[userId] || [];
    this.data.certificates[userId] = userCerts.filter((c) => c.id !== certId);
    this.save();
    return true;
  }

  // SETTINGS
  getSettings(userId) {
    return this.data.settings[userId] || null;
  }

  setSettings(userId, settings) {
    this.data.settings[userId] = {
      ...(this.data.settings[userId] || {}),
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.settings[userId];
  }
}

export const db = new Database();
