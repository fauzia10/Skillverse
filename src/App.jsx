import React, { useState, useEffect, useCallback, useRef } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { Header } from "./components/layout/Header";
import { Toast } from "./components/common/Toast";

import { DashboardPage } from "./pages/DashboardPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SkillsPage } from "./pages/SkillsPage";
import { AssessmentsPage } from "./pages/AssessmentsPage";
import { CareerGoalPage } from "./pages/CareerGoalPage";
import { GapAnalysisPage } from "./pages/GapAnalysisPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { CertificatesPage } from "./pages/CertificatesPage";
import { ProgressPage } from "./pages/ProgressPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LoginPage } from "./pages/LoginPage";
import { LandingPage } from "./pages/LandingPage";
import { AdminPage } from "./pages/AdminPage";

import { PAGE_TITLES } from "./constants/navigation";
import {
  INITIAL_SKILLS,
  INITIAL_PROJECTS,
  INITIAL_CERTIFICATES,
  INITIAL_PROFILE,
  DEFAULT_SETTINGS,
  DEFAULT_AVATAR,
} from "./data/mockData";
import {
  loadState,
  saveState,
  clearAllState,
  STORAGE_KEYS,
} from "./utils/storage";
import api, { getToken, setToken } from "./services/api";
import { fetchGitHubFullData } from "./utils/platformFetcher";
import { consumeOAuthRedirect } from "./utils/oauthRedirect";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [publicView, setPublicView] = useState("landing"); // "landing" | "login"
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"
  const [authLoading, setAuthLoading] = useState(() => Boolean(getToken()));

  // Authentication State
  const [authUser, setAuthUser] = useState({ isAuthenticated: false });

  // Persistent States
  const [avatar, setAvatar] = useState(() =>
    loadState(STORAGE_KEYS.AVATAR, DEFAULT_AVATAR)
  );
  const [profile, setProfile] = useState(() =>
    loadState(STORAGE_KEYS.PROFILE, INITIAL_PROFILE)
  );
  const [skills, setSkills] = useState(() =>
    loadState(STORAGE_KEYS.SKILLS, INITIAL_SKILLS)
  );
  const [projects, setProjects] = useState(() =>
    loadState(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS)
  );
  const [certificates, setCertificates] = useState(() =>
    loadState(STORAGE_KEYS.CERTIFICATES, INITIAL_CERTIFICATES)
  );
  const [settings, setSettings] = useState(() =>
    loadState(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  );
  const [broadcast, setBroadcast] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "" });

  // Sync to LocalStorage as cache/fallback
  useEffect(() => {
    saveState("skillverse_auth_user", authUser);
  }, [authUser]);

  // Only trust a session after the backend validates its signed token.
  useEffect(() => {
    if (!getToken()) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    api.auth.getMe()
      .then((res) => {
        if (!active) return;
        const saved = loadState("skillverse_auth_user", {});
        setAuthUser({
          ...saved,
          isAuthenticated: true,
          id: res.user?.id,
          username: res.user?.username,
          name: res.user?.name,
          email: res.user?.email,
        });
        if (res.profile) setProfile(res.profile);
        if (res.avatar) setAvatar(res.avatar);
      })
      .catch(() => {
        if (!active) return;
        setToken(null);
        setAuthUser({ isAuthenticated: false });
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    saveState(STORAGE_KEYS.AVATAR, avatar);
  }, [avatar]);

  useEffect(() => {
    saveState(STORAGE_KEYS.PROFILE, profile);
  }, [profile]);

  useEffect(() => {
    saveState(STORAGE_KEYS.SKILLS, skills);
  }, [skills]);

  useEffect(() => {
    saveState(STORAGE_KEYS.PROJECTS, projects);
  }, [projects]);

  useEffect(() => {
    saveState(STORAGE_KEYS.CERTIFICATES, certificates);
  }, [certificates]);

  useEffect(() => {
    saveState(STORAGE_KEYS.SETTINGS, settings);
  }, [settings]);

  const showToast = useCallback((message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: "" }), 2800);
  }, []);

  // Fetch verified data from backend when user logs in or mounts with valid token
  useEffect(() => {
    const fetchBackendData = async () => {
      const token = getToken();
      if (!token && !authUser?.isAuthenticated) return;

      try {
        const [profileRes, skillsRes, projectsRes, certsRes, settingsRes, broadRes] =
          await Promise.allSettled([
            api.profile.get(),
            api.skills.getAll(),
            api.projects.getAll(),
            api.certificates.getAll(),
            api.settings.get(),
            api.admin.getBroadcast(),
          ]);

        if (profileRes.status === "fulfilled" && profileRes.value?.profile) {
          setProfile(profileRes.value.profile);
          if (profileRes.value.avatar) setAvatar(profileRes.value.avatar);
        }
        if (skillsRes.status === "fulfilled" && skillsRes.value?.skills) {
          setSkills(skillsRes.value.skills);
        }
        if (projectsRes.status === "fulfilled" && projectsRes.value?.projects) {
          setProjects(projectsRes.value.projects);
        }
        if (certsRes.status === "fulfilled" && certsRes.value?.certificates) {
          setCertificates(certsRes.value.certificates);
        }
        if (settingsRes.status === "fulfilled" && settingsRes.value?.settings) {
          setSettings(settingsRes.value.settings);
        }
        if (broadRes.status === "fulfilled" && broadRes.value?.broadcast) {
          setBroadcast(broadRes.value.broadcast);
        }
      } catch (err) {
        console.warn("Backend sync notification:", err.message);
      }
    };

    if (authUser?.isAuthenticated) {
      fetchBackendData();
    }
  }, [authUser?.isAuthenticated]);

  const handleLogin = (userData) => {
    const isGoogle = userData.type === "google";
    const isGithub = userData.type === "github";
    const isOtp = userData.type === "email_otp";
    const isSignup = userData.type === "credentials_signup" || isGoogle || isGithub || isOtp;

    const user = {
      isAuthenticated: true,
      id: userData.id,
      username: userData.username || (userData.email ? userData.email.split("@")[0] : "student"),
      name: userData.name || "Student Developer",
      email: userData.email || "student@university.edu",
      provider:
        userData.provider ||
        (isGoogle
          ? "Google Identity Services"
          : isGithub
          ? "GitHub"
          : "SkillVerse Credentials"),
    };
    setAuthUser(user);

    if (userData.avatar) {
      setAvatar(userData.avatar);
    } else if (isGoogle) {
      const initial = (userData.name || "G").charAt(0).toUpperCase();
      const googleAvatar =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`
        <svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>
          <rect width='96' height='96' rx='48' fill='#4285F4'/>
          <text x='50%' y='56%' dominant-baseline='middle' text-anchor='middle' fill='#FFFFFF' font-size='42' font-family='Inter, sans-serif' font-weight='700'>${initial}</text>
        </svg>`);
      setAvatar(googleAvatar);
    } else if (isGithub) {
      setAvatar(
        `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(
          userData.username || "github"
        )}`
      );
    } else {
      setAvatar(DEFAULT_AVATAR);
    }

    if (isGithub) {
      const ghUsername = userData.githubUsername || userData.username || "fauzia10";

      // If full data was pre-fetched in modal
      if (Array.isArray(userData.projects) && userData.projects.length > 0) {
        setProjects(userData.projects);
      }
      if (Array.isArray(userData.skills) && userData.skills.length > 0) {
        setSkills(userData.skills);
      }

      setProfile({
        ...INITIAL_PROFILE,
        name: userData.name || ghUsername,
        email: userData.email || `${ghUsername.toLowerCase()}@users.noreply.github.com`,
        college: userData.college || "",
        degree: userData.degree || "",
        github: `https://github.com/${ghUsername}`,
        githubUsername: ghUsername,
        githubRepos: userData.repos || (userData.projects ? userData.projects.length : 4),
        githubContributions: userData.contributions || userData.totalCommits || 38,
        bio: userData.bio || "Full Stack Developer & Open Source Contributor",
        careerGoal: "Full Stack Engineer",
      });

      // If projects were not pre-fetched, fetch live GitHub repositories, commits & skills in background
      if (!userData.projects || userData.projects.length === 0) {
        fetchGitHubFullData(ghUsername)
          .then((fullData) => {
            if (fullData.projects && fullData.projects.length > 0) {
              setProjects(fullData.projects);
            }
            if (fullData.skills && fullData.skills.length > 0) {
              setSkills(fullData.skills);
            }
            if (fullData.avatar) {
              setAvatar(fullData.avatar);
            }
            setProfile((prev) => ({
              ...prev,
              name: fullData.name || prev.name,
              github: fullData.url || prev.github,
              githubUsername: fullData.username || prev.githubUsername,
              githubRepos: fullData.repos || prev.githubRepos,
              githubContributions: fullData.totalCommits || prev.githubContributions,
              bio: fullData.bio || prev.bio,
            }));
            showToast(
              `✨ Synced ${fullData.projects.length} GitHub projects and ${fullData.totalCommits} commits!`
            );
          })
          .catch((err) => {
            console.warn("GitHub background sync note:", err.message);
          });
      } else {
        showToast(
          `✨ Welcome @${ghUsername}! Synced ${userData.projects.length} GitHub repositories and ${
            userData.totalCommits || userData.contributions || 38
          } commits! 🚀`
        );
      }
    } else if (userData.profile) {
      setProfile(userData.profile);
    } else if (isSignup) {
      setSkills([]);
      setProjects([]);
      setCertificates([]);
      setProfile({
        ...INITIAL_PROFILE,
        name: userData.name || "Student Developer",
        email:
          userData.email ||
          (isGoogle ? "student@gmail.com" : "student@university.edu"),
        college: userData.college || "",
        degree: userData.degree || "",
        githubUsername:
          userData.githubUsername ||
          (isGithub ? userData.username : ""),
        bio: userData.bio || INITIAL_PROFILE.bio,
      });
      showToast(
        `Welcome to SkillVerse, ${userData.name || userData.username || "Developer"}! Fresh portfolio ready. 🚀`
      );
    } else {
      showToast(
        `Welcome back, ${userData.name || "Student"}! Signed in successfully. 🎉`
      );
    }
  };

  const oauthApplied = useRef(false);
  useEffect(() => {
    if (oauthApplied.current) return;
    const pending = consumeOAuthRedirect();
    if (!pending) return;
    oauthApplied.current = true;
    if (pending.error) {
      showToast(pending.error);
      setPublicView("login");
      return;
    }
    setToken(pending.token);
    handleLogin(pending.login);
  }, [handleLogin, showToast]);

  const handleLogout = () => {
    api.auth.logout();
    setAuthUser({ isAuthenticated: false });
    setPublicView("landing");
    showToast("Signed out. You can sign back in anytime.");
  };

  const handleOpenAuth = (mode = "login") => {
    setAuthMode(mode);
    setPublicView("login");
  };

  const handleAddSkill = async (skill) => {
    const tempId = skill.id || "sk_" + Date.now();
    const newSkill = { ...skill, id: tempId };
    setSkills((prev) => [newSkill, ...prev]);
    showToast(`Skill "${skill.name}" added successfully.`);

    try {
      const res = await api.skills.create(skill);
      if (res.skill) {
        setSkills((prev) => prev.map((s) => (s.id === tempId ? res.skill : s)));
      }
    } catch (err) {
      console.warn("Backend skill sync:", err.message);
    }
  };

  const handleDeleteSkill = async (skillId) => {
    setSkills((prev) => prev.filter((s) => s.id !== skillId));
    showToast("Skill removed.");

    try {
      await api.skills.delete(skillId);
    } catch (err) {
      console.warn("Backend skill delete sync:", err.message);
    }
  };

  const handleVerifySkill = async (skillId) => {
    setSkills((prev) =>
      prev.map((s) => (s.id === skillId ? { ...s, verified: true } : s))
    );
    showToast("Proficiency assessment passed! Verified badge awarded. 🎉");

    try {
      await api.skills.update(skillId, { verified: true });
    } catch (err) {
      console.warn("Backend skill verify sync:", err.message);
    }
  };

  const handleAddProject = async (project) => {
    const tempId = project.id || "pj_" + Date.now();
    const newProj = { ...project, id: tempId };
    setProjects((prev) => [newProj, ...prev]);
    showToast(`Project "${project.title}" published to showcase.`);

    try {
      const res = await api.projects.create(project);
      if (res.project) {
        setProjects((prev) => prev.map((p) => (p.id === tempId ? res.project : p)));
      }
    } catch (err) {
      console.warn("Backend project sync:", err.message);
    }
  };

  const handleDeleteProject = async (projectId) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    showToast("Project removed.");

    try {
      await api.projects.delete(projectId);
    } catch (err) {
      console.warn("Backend project delete sync:", err.message);
    }
  };

  const handleAddCertificate = async (cert) => {
    const tempId = cert.id || "cert_" + Date.now();
    const newCert = { ...cert, id: tempId };
    setCertificates((prev) => [newCert, ...prev]);
    showToast("Certificate added to verified ledger.");

    try {
      const res = await api.certificates.create(cert);
      if (res.certificate) {
        setCertificates((prev) => prev.map((c) => (c.id === tempId ? res.certificate : c)));
      }
    } catch (err) {
      console.warn("Backend certificate sync:", err.message);
    }
  };

  const handleDeleteCertificate = async (certId) => {
    setCertificates((prev) => prev.filter((c) => c.id !== certId));
    showToast("Certificate deleted.");

    try {
      await api.certificates.delete(certId);
    } catch (err) {
      console.warn("Backend certificate delete sync:", err.message);
    }
  };

  const handleUpdateProfile = async (newProfile) => {
    setProfile(newProfile);
    try {
      await api.profile.update(newProfile);
    } catch (err) {
      console.warn("Backend profile sync:", err.message);
    }
  };

  const handleUpdateAvatar = async (newAvatar) => {
    setAvatar(newAvatar);
    try {
      await api.profile.updateAvatar(newAvatar);
    } catch (err) {
      console.warn("Backend avatar sync:", err.message);
    }
  };

  const handleUpdateSettings = async (newSettings) => {
    setSettings(newSettings);
    showToast("Settings updated.");

    try {
      await api.settings.update(newSettings);
    } catch (err) {
      console.warn("Backend settings sync:", err.message);
    }
  };

  const handleResetData = () => {
    clearAllState();
    api.auth.logout();
    setAvatar(DEFAULT_AVATAR);
    setProfile(INITIAL_PROFILE);
    setSkills(INITIAL_SKILLS);
    setProjects(INITIAL_PROJECTS);
    setCertificates(INITIAL_CERTIFICATES);
    setSettings(DEFAULT_SETTINGS);
    showToast("All data reset to initial state.");
  };

  useEffect(() => {
    document.title = "SkillVerse · Verified Student Identity & Growth Platform";
  }, []);

  // Register the admin shortcut before any conditional render so hook order
  // stays consistent while the app moves between public and authenticated views.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "A" || e.key === "a")) {
        e.preventDefault();
        setActivePage((prev) => (prev === "admin" ? "dashboard" : "admin"));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // If user is not authenticated, show either LandingPage or dedicated LoginPage
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#090C12] text-[#94A3B8] flex items-center justify-center text-sm">
        Checking your secure session…
      </div>
    );
  }

  if (!authUser?.isAuthenticated) {
    if (publicView === "login") {
      return (
        <div
          className="min-h-screen bg-[#0A0D14] text-[#F1F5F9] font-[Inter,sans-serif]"
          style={{ fontFamily: "Inter, system-ui, sans-serif" }}
        >
          <LoginPage
            onLogin={handleLogin}
            onBackToLanding={() => setPublicView("landing")}
            initialMode={authMode}
          />
          <Toast show={toast.show} message={toast.message} />
        </div>
      );
    }

    return (
      <div
        className="min-h-screen bg-[#0A0D14] text-[#F1F5F9] font-[Inter,sans-serif]"
        style={{ fontFamily: "Inter, system-ui, sans-serif" }}
      >
        <LandingPage
          onLogin={handleLogin}
          onOpenAuth={handleOpenAuth}
        />
        <Toast show={toast.show} message={toast.message} />
      </div>
    );
  }

  let page;
  switch (activePage) {
    case "profile":
      page = (
        <ProfilePage
          profile={profile}
          setProfile={handleUpdateProfile}
          avatar={avatar}
          setAvatar={handleUpdateAvatar}
          showToast={showToast}
        />
      );
      break;
    case "skills":
      page = (
        <SkillsPage
          skills={skills}
          projects={projects}
          certificates={certificates}
          onAddSkill={handleAddSkill}
          onDeleteSkill={handleDeleteSkill}
          onVerifySkill={handleVerifySkill}
          onNavigate={setActivePage}
        />
      );
      break;
    case "assessments":
      page = (
        <AssessmentsPage
          skills={skills}
          projects={projects}
          certificates={certificates}
          onVerifySkill={handleVerifySkill}
          onNavigate={setActivePage}
        />
      );
      break;
    case "goal":
      page = (
        <CareerGoalPage
          profile={profile}
          setProfile={handleUpdateProfile}
          showToast={showToast}
        />
      );
      break;
    case "gap":
      page = (
        <GapAnalysisPage
          skills={skills}
          projects={projects}
          certificates={certificates}
          profile={profile}
          careerGoal={profile.careerGoal}
        />
      );
      break;
    case "projects":
      page = (
        <ProjectsPage
          projects={projects}
          onAddProject={handleAddProject}
        />
      );
      break;
    case "certificates":
      page = (
        <CertificatesPage
          certificates={certificates}
          onAddCertificate={handleAddCertificate}
          onDeleteCertificate={handleDeleteCertificate}
          studentName={profile.name}
          projectsCount={projects.length}
          skillsCount={skills.length}
        />
      );
      break;
    case "progress":
      page = (
        <ProgressPage
          skills={skills}
          projects={projects}
          certificates={certificates}
          profile={profile}
        />
      );
      break;
    case "settings":
      page = (
        <SettingsPage
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          profile={profile}
          onResetData={handleResetData}
          showToast={showToast}
        />
      );
      break;
    case "admin":
      page = (
        <AdminPage
          showToast={showToast}
          currentUser={authUser}
          onNavigate={setActivePage}
        />
      );
      break;
    default:
      page = (
        <DashboardPage
          skills={skills}
          projects={projects}
          certificates={certificates}
          profile={profile}
          setProfile={handleUpdateProfile}
          showToast={showToast}
          onAddSkill={handleAddSkill}
          onAddProject={handleAddProject}
          onNavigate={setActivePage}
          avatar={avatar}
        />
      );
  }

  return (
    <div
      className="min-h-screen bg-[#0A0D14] text-[#F1F5F9] font-[Inter,sans-serif]"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        profile={profile}
        avatar={avatar}
        authUser={authUser}
      />

      <div className="min-w-0 md:pl-[72px] pb-20 md:pb-8 transition-all duration-300">
        <Header
          onNavigate={setActivePage}
          onLogout={handleLogout}
          profile={profile}
          avatar={avatar}
          title={activePage === "dashboard" ? null : PAGE_TITLES[activePage]}
          activePage={activePage}
          authUser={authUser}
        />
        <main className="p-4 sm:px-8 sm:pb-8 pt-2 sm:pt-4">
          {broadcast && broadcast.text && activePage !== "admin" && (
            <div className="mb-4 p-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FBBF24]/15 via-[#F59E0B]/10 to-[#FBBF24]/15 border border-[#FBBF24]/30 flex items-center justify-between gap-3 text-xs shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="p-1 rounded-lg bg-[#FBBF24]/20 text-[#FBBF24] shrink-0 font-bold text-[10px]">
                  📢 ANNOUNCEMENT
                </span>
                <span className="text-[#F1F5F9] font-medium truncate">
                  {broadcast.text}
                </span>
              </div>
              {broadcast.link && (
                <a
                  href={broadcast.link}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-xl bg-[#FBBF24] text-black font-bold text-[11px] hover:bg-[#F59E0B] transition-colors shrink-0"
                >
                  {broadcast.linkText || "View"} &rarr;
                </a>
              )}
            </div>
          )}
          {page}
        </main>
      </div>

      <Toast show={toast.show} message={toast.message} />
    </div>
  );
}
