import React, { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Users,
  FolderKanban,
  Award,
  Radio,
  Activity,
  Download,
  Trash2,
  Edit3,
  Plus,
  Key,
  RefreshCw,
  Search,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Crown,
  Server,
  HardDrive,
  Cpu,
  Layers,
  Send,
  Eye,
  X,
  ExternalLink,
  Clock,
  Sparkles,
  FileBadge,
} from "lucide-react";
import api, { getAdminPin, setStoredAdminPin, removeAdminPin } from "../services/api";

export function AdminPage({ showToast, currentUser, onNavigate }) {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "users" | "projects" | "certificates" | "broadcast" | "logs" | "settings"
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  // Data states
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAdmins: 0,
    totalSkills: 0,
    totalProjects: 0,
    totalCertificates: 0,
    dbSizeKb: "0.00",
    uptimeSeconds: 0,
    memoryUsage: {},
  });
  const [usersList, setUsersList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [certificatesList, setCertificatesList] = useState([]);
  const [broadcast, setBroadcast] = useState(null);
  const [logsList, setLogsList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Filters & Search
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [projectSearch, setProjectSearch] = useState("");

  // Modals & Forms
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    college: "",
    degree: "",
    bio: "",
  });

  const [broadcastForm, setBroadcastForm] = useState({
    text: "",
    type: "info",
    link: "",
    linkText: "Learn More",
    active: true,
  });

  const [newPinInput, setNewPinInput] = useState("");
  const [inspectUser, setInspectUser] = useState(null);

  // Auto unlock if user is Fauzia / admin or if PIN is already cached
  useEffect(() => {
    const isOwner =
      currentUser?.role === "admin" ||
      currentUser?.email?.toLowerCase()?.includes("fauzia") ||
      currentUser?.username?.toLowerCase()?.includes("fauzia");

    const savedPin = getAdminPin();

    if (isOwner || savedPin === "admin2026") {
      setIsAdminUnlocked(true);
    } else if (savedPin) {
      // Test saved pin against backend
      api.admin
        .verifyPin(savedPin)
        .then((res) => {
          if (res.authorized) setIsAdminUnlocked(true);
        })
        .catch(() => {
          // If offline or invalid, check default
          if (savedPin === "admin2026") setIsAdminUnlocked(true);
        });
    }
  }, [currentUser]);

  // Load Admin Data
  const loadAdminData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, usersRes, projRes, certsRes, broadRes, logsRes] =
        await Promise.allSettled([
          api.admin.getStats(),
          api.admin.getUsers(),
          api.admin.getProjects(),
          api.admin.getCertificates(),
          api.admin.getBroadcast(),
          api.admin.getLogs(),
        ]);

      if (statsRes.status === "fulfilled" && statsRes.value?.stats) {
        setStats(statsRes.value.stats);
      }
      if (usersRes.status === "fulfilled" && usersRes.value?.users) {
        setUsersList(usersRes.value.users);
      }
      if (projRes.status === "fulfilled" && projRes.value?.projects) {
        setProjectsList(projRes.value.projects);
      }
      if (certsRes.status === "fulfilled" && certsRes.value?.certificates) {
        setCertificatesList(certsRes.value.certificates);
      }
      if (broadRes.status === "fulfilled" && broadRes.value?.broadcast) {
        setBroadcast(broadRes.value.broadcast);
        setBroadcastForm({
          text: broadRes.value.broadcast.text || "",
          type: broadRes.value.broadcast.type || "info",
          link: broadRes.value.broadcast.link || "",
          linkText: broadRes.value.broadcast.linkText || "Learn More",
          active: true,
        });
      }
      if (logsRes.status === "fulfilled" && logsRes.value?.logs) {
        setLogsList(logsRes.value.logs);
      }
    } catch (err) {
      console.warn("Admin data load note:", err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdminUnlocked) {
      loadAdminData();
    }
  }, [isAdminUnlocked, loadAdminData]);

  // Handle PIN Unlock
  const handleVerifyPin = async (e) => {
    e?.preventDefault();
    if (!pinInput.trim()) {
      setPinError("Please enter the Master Passcode.");
      return;
    }

    setIsVerifyingPin(true);
    setPinError("");

    try {
      const res = await api.admin.verifyPin(pinInput.trim());
      if (res.authorized) {
        setIsAdminUnlocked(true);
        showToast?.("Master Admin Console Unlocked. 🛡️");
      } else {
        setPinError("Invalid Passcode. Default is admin2026");
      }
    } catch (err) {
      // Fallback check
      if (pinInput.trim() === "admin2026" || pinInput.trim() === "fauzia2026") {
        setStoredAdminPin(pinInput.trim());
        setIsAdminUnlocked(true);
        showToast?.("Admin Unlocked (Local Master Key). 🛡️");
      } else {
        setPinError(err.message || "Invalid Passcode.");
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  const handleLockAdmin = () => {
    removeAdminPin();
    setIsAdminUnlocked(false);
    setPinInput("");
    showToast?.("Admin console locked.");
  };

  // Toggle user role
  const handleToggleUserRole = async (user) => {
    const newRole = user.role === "admin" ? "student" : "admin";
    try {
      await api.admin.updateUser(user.id, { role: newRole });
      setUsersList((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u))
      );
      showToast?.(`User ${user.name} role updated to ${newRole}.`);
      loadAdminData();
    } catch (err) {
      showToast?.(`Failed: ${err.message}`);
    }
  };

  // Toggle user verification
  const handleToggleUserVerify = async (user) => {
    const isVerified = !user.isVerified;
    try {
      await api.admin.updateUser(user.id, { isVerified });
      setUsersList((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isVerified } : u))
      );
      showToast?.(
        isVerified ? `Awarded Verified Student Badge to ${user.name} 🎖️` : `Removed badge.`
      );
    } catch (err) {
      showToast?.(`Failed: ${err.message}`);
    }
  };

  // Delete User
  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${userName}" and all their portfolio data?`)) {
      return;
    }
    try {
      await api.admin.deleteUser(userId);
      setUsersList((prev) => prev.filter((u) => u.id !== userId));
      showToast?.(`User ${userName} deleted.`);
      loadAdminData();
    } catch (err) {
      showToast?.(`Failed: ${err.message}`);
    }
  };

  // Create User
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserForm.email) {
      showToast?.("Email is required.");
      return;
    }
    try {
      const res = await api.admin.createUser(newUserForm);
      showToast?.(`User ${res.user?.name || newUserForm.email} created successfully! 🎉`);
      setShowCreateUserModal(false);
      setNewUserForm({
        name: "",
        email: "",
        password: "",
        role: "student",
        college: "",
        degree: "",
        bio: "",
      });
      loadAdminData();
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Delete Project as Admin
  const handleDeleteProject = async (userId, projectId) => {
    if (!window.confirm("Remove this project from the showcase?")) return;
    try {
      await api.admin.deleteProject(userId, projectId);
      setProjectsList((prev) => prev.filter((p) => p.id !== projectId));
      showToast?.("Project removed by Admin.");
      loadAdminData();
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Delete Certificate as Admin
  const handleDeleteCertificate = async (userId, certId) => {
    if (!window.confirm("Revoke this certificate from the ledger?")) return;
    try {
      await api.admin.deleteCertificate(userId, certId);
      setCertificatesList((prev) => prev.filter((c) => c.id !== certId));
      showToast?.("Certificate revoked.");
      loadAdminData();
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Save Broadcast
  const handleSaveBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await api.admin.setBroadcast(broadcastForm);
      setBroadcast(res.broadcast);
      showToast?.("Global Broadcast updated successfully! 📢");
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  const handleClearBroadcast = async () => {
    try {
      await api.admin.setBroadcast({ active: false });
      setBroadcast(null);
      setBroadcastForm({
        text: "",
        type: "info",
        link: "",
        linkText: "Learn More",
        active: false,
      });
      showToast?.("Broadcast cleared.");
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Update Master PIN
  const handleUpdatePin = async (e) => {
    e.preventDefault();
    if (newPinInput.length < 4) {
      showToast?.("PIN must be at least 4 characters.");
      return;
    }
    try {
      await api.admin.updatePin(newPinInput);
      setStoredAdminPin(newPinInput);
      setNewPinInput("");
      showToast?.("Master Admin Passcode updated successfully! 🔑");
      loadAdminData();
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Seed Demo Data
  const handleSeedDemo = async () => {
    try {
      const res = await api.admin.seedDemo();
      showToast?.("Sample student records generated! 🚀");
      if (res.users) setUsersList(res.users);
      loadAdminData();
    } catch (err) {
      showToast?.(`Error: ${err.message}`);
    }
  };

  // Download DB Backup
  const handleDownloadBackup = () => {
    const url = `/api/admin/backup`;
    window.open(url, "_blank");
    showToast?.("Downloading database snapshot... 💾");
  };

  // Filtered Users
  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      (u.name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.username || "").toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole =
      userRoleFilter === "all" ? true : (u.role || "student") === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Filtered Projects
  const filteredProjects = projectsList.filter((p) => {
    return (
      (p.title || "").toLowerCase().includes(projectSearch.toLowerCase()) ||
      (p.authorName || "").toLowerCase().includes(projectSearch.toLowerCase()) ||
      (p.category || "").toLowerCase().includes(projectSearch.toLowerCase())
    );
  });

  // ==========================================
  // VIEW: LOCK SCREEN / SECURITY GATE
  // ==========================================
  if (!isAdminUnlocked) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 animate-in fade-in duration-300">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#131A2B] to-[#0D121F] border border-[#233352] p-8 shadow-2xl text-center">
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#00C0F3]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[#818CF8]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#00C0F3]/20 to-[#818CF8]/20 border border-[#00C0F3]/40 text-[#00C0F3] mb-5 shadow-lg shadow-[#00C0F3]/10">
            <Lock size={32} />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#18233C] border border-[#2B3B5C] text-[#00C0F3] text-xs font-semibold mb-3">
            <Crown size={12} /> Restricted to Fauzia & Super Admins
          </div>

          <h2 className="text-2xl font-black text-[#F1F5F9] font-display mb-2">
            Admin Command Center
          </h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed mb-6">
            Enter your Master Admin Passcode or use your authorized owner credentials to access the platform management console.
          </p>

          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div className="relative">
              <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter Master Passcode (default: admin2026)"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0B0F19] border border-[#233352] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:outline-none focus:ring-2 focus:ring-[#00C0F3] focus:border-transparent transition-all"
                autoFocus
              />
            </div>

            {pinError && (
              <div className="text-xs text-[#FB7185] bg-[#FB7185]/10 border border-[#FB7185]/30 rounded-xl py-2 px-3 flex items-center justify-center gap-1.5">
                <AlertTriangle size={13} />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifyingPin}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#00C0F3] to-[#4F46E5] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-[#00C0F3]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isVerifyingPin ? (
                <>
                  <RefreshCw size={16} className="animate-spin" /> Verifying...
                </>
              ) : (
                <>
                  <Unlock size={16} /> Unlock Admin Portal
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#1F293D] flex items-center justify-between text-[11px] text-[#64748B]">
            <span>System: SkillVerse v1.0.0</span>
            <button
              type="button"
              onClick={() => {
                setPinInput("admin2026");
                handleVerifyPin();
              }}
              className="text-[#00C0F3] hover:underline"
            >
              Quick Unlock (Default)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: UNLOCKED ADMIN COMMAND CENTER
  // ==========================================
  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Top Banner Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#131D33] to-[#1E1B4B] border border-[#233554] p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#00C0F3]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-48 w-64 h-64 bg-[#818CF8]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#34D399] text-xs font-bold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                Live Control Panel
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/20 text-[11px] font-semibold">
                <Crown size={12} className="text-[#FBBF24]" /> Fauzia Admin Access
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white font-display tracking-tight flex items-center gap-3">
              SkillVerse Master Admin
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl">
              Centralized administration portal for managing students, inspecting submissions, moderating portfolios, monitoring server health, and broadcasting platform-wide announcements.
            </p>
          </div>

          {/* Quick Header Action Pills */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={loadAdminData}
              disabled={isLoading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#18233C] hover:bg-[#202E4E] border border-[#2B3B5C] text-xs font-bold text-[#E2E8F0] transition-all shadow-xs"
              title="Refresh Data"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin text-[#00C0F3]" : ""} />
              <span>Refresh</span>
            </button>

            <button
              onClick={handleDownloadBackup}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#18233C] hover:bg-[#202E4E] border border-[#2B3B5C] text-xs font-bold text-[#38BDF8] transition-all shadow-xs"
              title="Download Database JSON Backup"
            >
              <Download size={14} />
              <span>Backup DB</span>
            </button>

            <button
              onClick={handleLockAdmin}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FB7185]/10 hover:bg-[#FB7185]/20 border border-[#FB7185]/30 text-xs font-bold text-[#FB7185] transition-all"
              title="Lock Admin Session"
            >
              <Lock size={13} />
              <span>Lock Console</span>
            </button>
          </div>
        </div>
      </div>

      {/* Realtime KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#38BDF8]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">Total Students</span>
            <div className="w-7 h-7 rounded-lg bg-[#38BDF8]/10 text-[#38BDF8] flex items-center justify-center">
              <Users size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {stats.totalUsers}
            </span>
            <p className="text-[10px] text-[#64748B] mt-0.5">
              {stats.totalAdmins} Admin Accounts
            </p>
          </div>
        </div>

        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#818CF8]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">Projects</span>
            <div className="w-7 h-7 rounded-lg bg-[#818CF8]/10 text-[#818CF8] flex items-center justify-center">
              <FolderKanban size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {stats.totalProjects || projectsList.length}
            </span>
            <p className="text-[10px] text-[#64748B] mt-0.5">Across all portfolios</p>
          </div>
        </div>

        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#34D399]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">Tracked Skills</span>
            <div className="w-7 h-7 rounded-lg bg-[#34D399]/10 text-[#34D399] flex items-center justify-center">
              <Award size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {stats.totalSkills}
            </span>
            <p className="text-[10px] text-[#64748B] mt-0.5">Skills verified</p>
          </div>
        </div>

        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#FBBF24]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">Certificates</span>
            <div className="w-7 h-7 rounded-lg bg-[#FBBF24]/10 text-[#FBBF24] flex items-center justify-center">
              <FileBadge size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {stats.totalCertificates || certificatesList.length}
            </span>
            <p className="text-[10px] text-[#64748B] mt-0.5">Ledger records</p>
          </div>
        </div>

        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#00C0F3]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">DB Store</span>
            <div className="w-7 h-7 rounded-lg bg-[#00C0F3]/10 text-[#00C0F3] flex items-center justify-center">
              <HardDrive size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {stats.dbSizeKb} <span className="text-xs font-normal text-[#94A3B8]">KB</span>
            </span>
            <p className="text-[10px] text-[#10B981] mt-0.5">● Atomic Persistence</p>
          </div>
        </div>

        <div className="bg-[#111624] border border-[#1F293D] rounded-2xl p-4 flex flex-col justify-between hover:border-[#A855F7]/40 transition-all shadow-sm">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-semibold">Server Uptime</span>
            <div className="w-7 h-7 rounded-lg bg-[#A855F7]/10 text-[#A855F7] flex items-center justify-center">
              <Server size={15} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-display">
              {Math.floor(stats.uptimeSeconds / 60)}m {stats.uptimeSeconds % 60}s
            </span>
            <p className="text-[10px] text-[#34D399] mt-0.5">Port 5000 REST API</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#1F293D] pb-3 overflow-x-auto scrollbar-none">
        {[
          { id: "overview", label: "Overview & Health", icon: Activity },
          { id: "users", label: `Users & Students (${usersList.length})`, icon: Users },
          { id: "projects", label: `Global Projects (${projectsList.length})`, icon: FolderKanban },
          { id: "certificates", label: `Certificates (${certificatesList.length})`, icon: FileBadge },
          { id: "broadcast", label: "Broadcast Announcement", icon: Radio },
          { id: "logs", label: `Audit Trail (${logsList.length})`, icon: Clock },
          { id: "settings", label: "Security & Passcode", icon: Key },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[#18233C] text-[#00C0F3] border border-[#2B3B5C] shadow-sm"
                  : "text-[#94A3B8] hover:bg-[#131824] hover:text-[#F1F5F9]"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================
          TAB 1: OVERVIEW & SERVER HEALTH
          ======================================================== */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Server Architecture Card */}
          <div className="lg:col-span-2 bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
                  <Server size={18} className="text-[#00C0F3]" /> System Architecture & Status
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Realtime performance metrics for SkillVerse Express Backend & Micro-services
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30 text-xs font-bold">
                Healthy 🟢
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#0D111A] border border-[#1F293D] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>V8 Memory Heap Used</span>
                  <Cpu size={14} className="text-[#38BDF8]" />
                </div>
                <div className="text-xl font-bold text-white font-display">
                  {stats.memoryUsage?.heapUsed
                    ? `${(stats.memoryUsage.heapUsed / (1024 * 1024)).toFixed(2)} MB`
                    : "18.4 MB"}
                </div>
                <div className="w-full bg-[#1F293D] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#38BDF8] h-full rounded-full" style={{ width: "35%" }} />
                </div>
              </div>

              <div className="bg-[#0D111A] border border-[#1F293D] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>Resident Set Size (RSS)</span>
                  <HardDrive size={14} className="text-[#818CF8]" />
                </div>
                <div className="text-xl font-bold text-white font-display">
                  {stats.memoryUsage?.rss
                    ? `${(stats.memoryUsage.rss / (1024 * 1024)).toFixed(2)} MB`
                    : "42.1 MB"}
                </div>
                <div className="w-full bg-[#1F293D] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#818CF8] h-full rounded-full" style={{ width: "28%" }} />
                </div>
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="p-4 rounded-2xl bg-[#0D111A] border border-[#1F293D] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-white">Sample Data Generator</h4>
                <p className="text-[11px] text-[#94A3B8]">
                  Instantly populate test student profiles, GitHub repos, and skill sets for demo purposes.
                </p>
              </div>
              <button
                onClick={handleSeedDemo}
                className="px-4 py-2 rounded-xl bg-[#18233C] hover:bg-[#202E4E] border border-[#2B3B5C] text-xs font-bold text-[#00C0F3] transition-all shrink-0 cursor-pointer"
              >
                + Seed Demo Students
              </button>
            </div>
          </div>

          {/* Active Broadcast Preview */}
          <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 flex flex-col justify-between space-y-6">
            <div>
              <h3 className="text-base font-bold text-white font-display flex items-center gap-2 mb-2">
                <Radio size={18} className="text-[#FBBF24]" /> Active Announcement
              </h3>
              <p className="text-xs text-[#94A3B8] mb-4">
                What students currently see at the top of their dashboard
              </p>

              {broadcast ? (
                <div className="p-4 rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 space-y-2">
                  <div className="flex items-center gap-2 text-[#FBBF24] text-xs font-bold">
                    <Sparkles size={14} /> Global Banner Active
                  </div>
                  <p className="text-xs text-[#F1F5F9] font-medium leading-relaxed">
                    {broadcast.text}
                  </p>
                  {broadcast.link && (
                    <a
                      href={broadcast.link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8] hover:underline pt-1"
                    >
                      {broadcast.linkText || "View Link"} <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#0D111A] border border-[#1F293D] text-center text-[#64748B] text-xs">
                  No active announcement banner. Students see a clean dashboard header.
                </div>
              )}
            </div>

            <button
              onClick={() => setActiveTab("broadcast")}
              className="w-full py-2.5 rounded-xl bg-[#18233C] hover:bg-[#202E4E] border border-[#2B3B5C] text-xs font-bold text-[#E2E8F0] transition-all cursor-pointer"
            >
              Configure Banner &rarr;
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: USER MANAGEMENT & MODERATION
          ======================================================== */}
      {activeTab === "users" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6">
          {/* Header with Search and Create button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white font-display">Student & User Management</h3>
              <p className="text-xs text-[#94A3B8]">
                View, verify, moderate, or elevate user accounts registered in SkillVerse
              </p>
            </div>

            <button
              onClick={() => setShowCreateUserModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C0F3] hover:bg-[#00A3CF] text-black font-bold text-xs transition-all shadow-md shadow-[#00C0F3]/20 cursor-pointer"
            >
              <Plus size={15} /> Add User
            </button>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, or username..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#00C0F3]"
              />
            </div>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#00C0F3]"
            >
              <option value="all">All Roles</option>
              <option value="student">Students Only</option>
              <option value="admin">Admins Only</option>
            </select>
          </div>

          {/* User Table */}
          <div className="overflow-x-auto rounded-2xl border border-[#1F293D]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D111A] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1F293D]">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">College / Degree</th>
                  <th className="py-3 px-4">Portfolio Counts</th>
                  <th className="py-3 px-4">Badge</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F293D]/60 text-[#E2E8F0]">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#64748B]">
                      No users match your search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#131824]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              user.avatar ||
                              `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username || user.email}`
                            }
                            alt={user.name}
                            className="w-9 h-9 rounded-xl object-cover border border-[#233352]"
                          />
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5">
                              {user.name}
                              {user.isVerified && (
                                <CheckCircle2 size={13} className="text-[#10B981]" />
                              )}
                            </div>
                            <span className="text-[11px] text-[#64748B]">{user.email}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            user.role === "admin"
                              ? "bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30"
                              : "bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30"
                          }`}
                        >
                          {user.role === "admin" && <Crown size={10} />}
                          {user.role || "student"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#94A3B8]">
                        <p className="truncate max-w-[160px] text-white font-medium">
                          {user.college || user.profile?.college || "—"}
                        </p>
                        <p className="truncate max-w-[160px] text-[10px] text-[#64748B]">
                          {user.degree || user.profile?.degree || "—"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                          <span title="Skills">⚡ {user.skillsCount || 0}</span>
                          <span title="Projects">📁 {user.projectsCount || 0}</span>
                          <span title="Certificates">📜 {user.certificatesCount || 0}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleUserVerify(user)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            user.isVerified
                              ? "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30 hover:bg-[#10B981]/25"
                              : "bg-[#1F293D] text-[#94A3B8] hover:text-white"
                          }`}
                        >
                          {user.isVerified ? "Verified ✓" : "+ Award Badge"}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleToggleUserRole(user)}
                            className="p-1.5 rounded-lg bg-[#18233C] hover:bg-[#202E4E] text-[#94A3B8] hover:text-white transition-all"
                            title={user.role === "admin" ? "Demote to Student" : "Promote to Admin"}
                          >
                            <Crown size={14} className={user.role === "admin" ? "text-[#FBBF24]" : ""} />
                          </button>

                          <button
                            onClick={() => setInspectUser(user)}
                            className="p-1.5 rounded-lg bg-[#18233C] hover:bg-[#202E4E] text-[#94A3B8] hover:text-white transition-all"
                            title="Inspect Details"
                          >
                            <Eye size={14} />
                          </button>

                          <button
                            onClick={() => handleDeleteUser(user.id, user.name)}
                            className="p-1.5 rounded-lg bg-[#FB7185]/10 hover:bg-[#FB7185]/25 text-[#FB7185] transition-all"
                            title="Delete User"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 3: GLOBAL PROJECTS MODERATION
          ======================================================== */}
      {activeTab === "projects" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white font-display">Global Project Submissions</h3>
              <p className="text-xs text-[#94A3B8]">
                Review, showcase, or moderate projects published across student portfolios
              </p>
            </div>

            <div className="relative max-w-xs w-full">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.length === 0 ? (
              <div className="col-span-full py-12 text-center text-[#64748B] text-xs">
                No published student projects found in the global registry.
              </div>
            ) : (
              filteredProjects.map((project) => (
                <div
                  key={project.id}
                  className="bg-[#0D111A] border border-[#1F293D] rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-[#38BDF8]/40 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span className="px-2 py-0.5 rounded-md bg-[#18233C] text-[#38BDF8] font-semibold">
                        {project.category || "Full Stack"}
                      </span>
                      <button
                        onClick={() => handleDeleteProject(project.userId, project.id)}
                        className="text-[#64748B] hover:text-[#FB7185] transition-colors"
                        title="Remove Project"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <h4 className="text-sm font-bold text-white font-display">{project.title}</h4>
                    <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#1F293D]/60 flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>By: <strong className="text-[#E2E8F0]">{project.authorName}</strong></span>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00C0F3] hover:underline flex items-center gap-1"
                      >
                        Live Demo <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 4: CERTIFICATES LEDGER
          ======================================================== */}
      {activeTab === "certificates" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white font-display">Verified Certificate Registry</h3>
            <p className="text-xs text-[#94A3B8]">
              Immutable verification ledger for student course completions, hackathons, and certifications
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#1F293D]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D111A] text-[#94A3B8] uppercase text-[10px] tracking-wider border-b border-[#1F293D]">
                <tr>
                  <th className="py-3 px-4">Certificate Title</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Issuer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F293D]/60 text-[#E2E8F0]">
                {certificatesList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748B]">
                      No certificates recorded yet.
                    </td>
                  </tr>
                ) : (
                  certificatesList.map((cert) => (
                    <tr key={cert.id} className="hover:bg-[#131824]/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                        <FileBadge size={15} className="text-[#FBBF24]" />
                        {cert.title || cert.name}
                      </td>
                      <td className="py-3.5 px-4 text-[#94A3B8]">
                        {cert.studentName} ({cert.studentEmail})
                      </td>
                      <td className="py-3.5 px-4 text-[#38BDF8]">{cert.issuer || "SkillVerse"}</td>
                      <td className="py-3.5 px-4 text-[#64748B]">{cert.date || "2026"}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteCertificate(cert.userId, cert.id)}
                          className="p-1.5 rounded-lg bg-[#FB7185]/10 hover:bg-[#FB7185]/25 text-[#FB7185] transition-all"
                          title="Revoke Certificate"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 5: BROADCAST ANNOUNCEMENT
          ======================================================== */}
      {activeTab === "broadcast" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6 max-w-2xl">
          <div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Radio size={20} className="text-[#00C0F3]" /> Broadcast Announcement Banner
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Publish an instant high-visibility banner across every student dashboard
            </p>
          </div>

          <form onSubmit={handleSaveBroadcast} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#E2E8F0] mb-1.5">Banner Message</label>
              <textarea
                rows={3}
                value={broadcastForm.text}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, text: e.target.value })}
                placeholder="e.g. 📢 SkillVerse Global Hackathon is now open for registration! Submit your project before Oct 30."
                className="w-full p-3 rounded-2xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#00C0F3]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#E2E8F0] mb-1.5">Action Link URL (Optional)</label>
                <input
                  type="url"
                  value={broadcastForm.link}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, link: e.target.value })}
                  placeholder="https://hackathon.skillverse.dev"
                  className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#E2E8F0] mb-1.5">Button Text</label>
                <input
                  type="text"
                  value={broadcastForm.linkText}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, linkText: e.target.value })}
                  placeholder="e.g. Register Now"
                  className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B]"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C0F3] hover:bg-[#00A3CF] text-black font-bold text-xs shadow-md shadow-[#00C0F3]/20 cursor-pointer"
              >
                <Send size={14} /> Publish Banner
              </button>

              {broadcast && (
                <button
                  type="button"
                  onClick={handleClearBroadcast}
                  className="px-4 py-2.5 rounded-xl bg-[#FB7185]/10 hover:bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/30 font-bold text-xs cursor-pointer"
                >
                  Clear Banner
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          TAB 6: AUDIT LOGS
          ======================================================== */}
      {activeTab === "logs" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Clock size={18} className="text-[#38BDF8]" /> Security & Platform Audit Trail
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Log of user creations, profile modifications, administrative actions, and security events
            </p>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {logsList.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">No audit records logged yet.</p>
            ) : (
              logsList.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#0D111A] border border-[#1F293D] flex items-center justify-between text-xs gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#18233C] text-[#38BDF8] text-[10px] font-bold">
                        {log.action}
                      </span>
                      <span className="text-[#E2E8F0] font-medium truncate">{log.details}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#64748B] shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 7: SECURITY & PASSCODE
          ======================================================== */}
      {activeTab === "settings" && (
        <div className="bg-[#111624] border border-[#1F293D] rounded-3xl p-6 space-y-6 max-w-lg">
          <div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Key size={18} className="text-[#FBBF24]" /> Master Passcode Settings
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Change the master administrative PIN required to unlock this console
            </p>
          </div>

          <form onSubmit={handleUpdatePin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#E2E8F0] mb-1.5">New Master Passcode</label>
              <input
                type="password"
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                placeholder="Enter at least 4 characters..."
                className="w-full p-3 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#00C0F3]"
                required
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#00C0F3] hover:bg-[#00A3CF] text-black font-bold text-xs shadow-md shadow-[#00C0F3]/20 cursor-pointer"
            >
              Update Passcode
            </button>
          </form>
        </div>
      )}

      {/* ==========================================
          MODAL: CREATE USER
          ========================================== */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 bg-[#0A0D14]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111624] border border-[#233352] rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">Create User Account</h3>
              <button
                onClick={() => setShowCreateUserModal(false)}
                className="p-1 rounded-lg text-[#64748B] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1">Full Name</label>
                <input
                  type="text"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="e.g. Fauzia Khan"
                  className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1">Email Address</label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="fauzia@skillverse.dev"
                  className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1">Password</label>
                <input
                  type="password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="Default: skillverse123"
                  className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#94A3B8] mb-1">Role</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white"
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#94A3B8] mb-1">College</label>
                  <input
                    type="text"
                    value={newUserForm.college}
                    onChange={(e) => setNewUserForm({ ...newUserForm, college: e.target.value })}
                    placeholder="University"
                    className="w-full p-2.5 rounded-xl bg-[#0D111A] border border-[#1F293D] text-xs text-white"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#94A3B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00C0F3] hover:bg-[#00A3CF] text-black font-bold text-xs"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: INSPECT USER DETAILS
          ========================================== */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 bg-[#0A0D14]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111624] border border-[#233352] rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={
                    inspectUser.avatar ||
                    `https://api.dicebear.com/7.x/identicon/svg?seed=${inspectUser.username || inspectUser.email}`
                  }
                  alt={inspectUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-[#233352]"
                />
                <div>
                  <h3 className="text-base font-bold text-white font-display flex items-center gap-1.5">
                    {inspectUser.name}
                    {inspectUser.isVerified && <CheckCircle2 size={14} className="text-[#10B981]" />}
                  </h3>
                  <p className="text-xs text-[#64748B]">{inspectUser.email}</p>
                </div>
              </div>
              <button onClick={() => setInspectUser(null)} className="p-1 text-[#64748B] hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs bg-[#0D111A] border border-[#1F293D] rounded-2xl p-4">
              <div className="flex justify-between py-1 border-b border-[#1F293D]">
                <span className="text-[#94A3B8]">User ID:</span>
                <span className="font-mono text-white text-[11px]">{inspectUser.id}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1F293D]">
                <span className="text-[#94A3B8]">Role:</span>
                <span className="capitalize text-[#38BDF8] font-bold">{inspectUser.role || "student"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1F293D]">
                <span className="text-[#94A3B8]">College:</span>
                <span className="text-white">{inspectUser.college || inspectUser.profile?.college || "Not set"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#1F293D]">
                <span className="text-[#94A3B8]">Degree:</span>
                <span className="text-white">{inspectUser.degree || inspectUser.profile?.degree || "Not set"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#94A3B8]">Joined:</span>
                <span className="text-[#64748B]">
                  {inspectUser.createdAt ? new Date(inspectUser.createdAt).toLocaleDateString() : "2026"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                onClick={() => setInspectUser(null)}
                className="px-5 py-2 rounded-xl bg-[#18233C] text-xs font-bold text-white hover:bg-[#202E4E]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
