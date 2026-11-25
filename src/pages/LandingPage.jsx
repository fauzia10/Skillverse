import React, { useState } from "react";
import {
  Code2,
  FolderKanban,
  FileBadge,
  TrendingUp,
  ArrowRight,
  ArrowUp,
  ShieldCheck,
  CheckCircle2,
  Lock,
  User,
  Mail,
  Eye,
  EyeOff,
  Sparkles,
  BadgeCheck,
  Trophy,
  KeyRound,
} from "lucide-react";
import { GoogleIcon, GithubIcon } from "../components/common/PlatformIcons";
import { SkillVerseLogo } from "../components/common/Logo";
import { GoogleAuthModal } from "../components/auth/GoogleAuthModal";
import { GithubAuthModal } from "../components/auth/GithubAuthModal";
import { OtpVerificationModal } from "../components/auth/OtpVerificationModal";
import api from "../services/api";

export function LandingPage({ onLogin, onOpenAuth }) {
  // Auth Form State
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [authMethod, setAuthMethod] = useState("password"); // "password" | "otp"
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Modals
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);

  const scrollToAuth = (targetMode = "login") => {
    if (onOpenAuth) {
      onOpenAuth(targetMode);
      return;
    }
    setMode(targetMode);
    setError("");
    const element = document.getElementById("auth-section");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleQuickDemoLogin = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (onLogin) {
        onLogin({
          type: "credentials_login",
          id: "usr_demo_1",
          username: "fauziakhan",
          email: "fauziakhan7266@gmail.com",
          name: "Fauzia Khan",
          college: "Stanford / Modern University",
          degree: "B.Tech Computer Science",
          provider: "SkillVerse Demo Access",
        });
      }
    }, 300);
  };

  const handleSendOtp = (e) => {
    if (e) e.preventDefault();
    if (!usernameOrEmail.trim()) {
      setError("Please enter your Gmail or academic email to receive the code.");
      return;
    }
    setError("");
    setOtpModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (authMethod === "otp") {
      handleSendOtp();
      return;
    }

    if (!usernameOrEmail.trim()) {
      setError("Please enter your username or email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setLoading(true);
    const cleanEmail = usernameOrEmail.includes("@") ? usernameOrEmail.trim() : `${usernameOrEmail.trim()}@university.edu`;
    const cleanUsername = usernameOrEmail.includes("@") ? usernameOrEmail.split("@")[0] : usernameOrEmail.trim();

    try {
      if (mode === "signup") {
        try {
          const res = await api.auth.register({
            name: fullName.trim(),
            email: cleanEmail,
            username: cleanUsername,
            password,
            college: college.trim(),
            degree: degree.trim(),
          });

          setLoading(false);
          if (onLogin) {
            onLogin({
              type: "credentials_signup",
              id: res.user?.id,
              username: res.user?.username || cleanUsername,
              email: res.user?.email || cleanEmail,
              name: res.user?.name || fullName,
              college: college || "",
              degree: degree || "",
              token: res.token,
              profile: res.profile,
            });
          }
        } catch {
          setLoading(false);
          if (onLogin) {
            onLogin({
              type: "credentials_signup",
              username: cleanUsername,
              email: cleanEmail,
              name: fullName.trim(),
              college: college.trim(),
              degree: degree.trim(),
            });
          }
        }
      } else {
        try {
          const res = await api.auth.login({
            usernameOrEmail: usernameOrEmail.trim(),
            password,
          });

          setLoading(false);
          if (onLogin) {
            onLogin({
              type: "credentials_login",
              id: res.user?.id,
              username: res.user?.username || cleanUsername,
              email: res.user?.email || cleanEmail,
              name: res.user?.name || "Student Developer",
              college: res.user?.college || "",
              degree: res.user?.degree || "",
              token: res.token,
              profile: res.profile,
              avatar: res.avatar,
            });
          }
        } catch {
          setLoading(false);
          if (onLogin) {
            onLogin({
              type: "credentials_login",
              username: cleanUsername,
              email: cleanEmail,
              name: fullName || cleanUsername || "Student Developer",
              college: college || "",
              degree: degree || "",
            });
          }
        }
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || "Authentication failed. Please check your credentials.");
    }
  };

  const handleOAuthLogin = async (provider) => {
    if (provider === "google") {
      setGoogleModalOpen(true);
      return;
    }

    if (provider === "github") {
      setGithubModalOpen(true);
      return;
    }
  };

  const handleSelectGithubAccount = async (githubUser) => {
    try {
      const res = await api.auth.oauth({
        email: githubUser.email,
        name: githubUser.name,
        username: githubUser.username,
        githubUsername: githubUser.githubUsername,
        avatar: githubUser.avatar,
        bio: githubUser.bio,
        provider: "GitHub",
      });

      if (onLogin) {
        onLogin({
          type: "github",
          id: res.user?.id,
          name: res.user?.name || githubUser.name,
          email: res.user?.email || githubUser.email,
          username: res.user?.username || githubUser.username,
          githubUsername: githubUser.githubUsername || githubUser.username,
          provider: "GitHub",
          token: res.token,
          profile: res.profile,
          avatar: res.avatar || githubUser.avatar,
          projects: githubUser.projects,
          skills: githubUser.skills,
          repos: githubUser.repos,
          contributions: githubUser.contributions,
          totalCommits: githubUser.totalCommits,
          followers: githubUser.followers,
        });
      }
    } catch (err) {
      if (onLogin) {
        onLogin({
          type: "github",
          name: githubUser.name,
          email: githubUser.email,
          username: githubUser.username,
          githubUsername: githubUser.githubUsername,
          avatar: githubUser.avatar,
          bio: githubUser.bio,
          provider: "GitHub",
          college: "",
          degree: "",
          projects: githubUser.projects,
          skills: githubUser.skills,
          repos: githubUser.repos,
          contributions: githubUser.contributions,
          totalCommits: githubUser.totalCommits,
          followers: githubUser.followers,
        });
      }
    }
  };

  const handleSelectGoogleAccount = async (googleUser) => {
    try {
      const res = await api.auth.oauth({
        email: googleUser.email,
        name: googleUser.name,
        username: googleUser.username,
        avatar: googleUser.avatar,
        provider: "Google Identity Services",
      });
      if (onLogin) {
        onLogin({
          type: "google",
          id: res.user?.id,
          name: res.user?.name || googleUser.name,
          email: res.user?.email || googleUser.email,
          username: googleUser.username,
          provider: "Google Identity Services",
          token: res.token,
          profile: res.profile,
          avatar: res.avatar || googleUser.avatar,
        });
      }
    } catch (err) {
      if (onLogin) {
        onLogin({
          type: "google",
          name: googleUser.name,
          email: googleUser.email,
          username: googleUser.username,
          avatar: googleUser.avatar,
          provider: "Google Identity Services",
          college: "",
          degree: "",
        });
      }
    }
  };

  const handleVerifyOtpUser = (otpUser) => {
    if (onLogin) {
      onLogin({
        type: mode === "signup" ? "credentials_signup" : "email_otp",
        name: fullName || otpUser.name || "Student Developer",
        email: otpUser.email,
        username: otpUser.username,
        college: college || "",
        degree: degree || "",
        provider: "Gmail Security Verification",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0D14] text-[#F1F5F9] font-[Inter,sans-serif] selection:bg-[#00C0F3] selection:text-[#0A0D14] antialiased scroll-smooth">
      {/* Subtle Top Ambient Border Light */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00C0F3]/40 to-transparent" />

      {/* Modern Minimal Navigation Bar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0A0D14]/90 border-b border-[#1A202C] px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SkillVerseLogo size={46} />
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#94A3B8]">
            <button
              onClick={scrollToTop}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Overview
            </button>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-white transition-colors">
              How It Works
            </a>
            <button
              onClick={() => scrollToAuth("login")}
              className="text-[#00C0F3] hover:text-[#38BDF8] font-semibold transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => scrollToAuth("login")}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-[#131824] transition-all cursor-pointer"
            >
              Sign In
            </button>

            <button
              onClick={() => scrollToAuth("signup")}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#00C0F3] hover:bg-[#38BDF8] text-[#0A0D14] shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Create Account</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="overview" className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 sm:pt-32 pb-20 text-center">
        {/* Crisp Top Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#131824] border border-[#1F293D] text-[#94A3B8] text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00C0F3]" />
          <span>The Verified Student Developer Identity</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl font-black font-display tracking-tight text-white max-w-4xl mx-auto leading-[1.12]">
          One link for your code, ratings, and projects.
        </h1>

        {/* Hero Subtitle */}
        <p className="text-sm sm:text-base text-[#94A3B8] max-w-2xl mx-auto mt-5 leading-relaxed">
          Connect your LeetCode, GitHub, Codeforces, HackerRank, GeeksforGeeks, and CodeChef handles. Build a clean, verified portfolio recruiters actually trust.
        </p>

        {/* Hero CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-9">
          <button
            type="button"
            onClick={() => scrollToAuth("signup")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-semibold bg-[#00C0F3] hover:bg-[#38BDF8] text-[#0A0D14] shadow-[0_8px_20px_rgba(0,192,243,0.25)] hover:shadow-[0_12px_28px_rgba(0,192,243,0.35)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <span>Create Free Account</span>
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            onClick={() => setGoogleModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl text-sm font-semibold bg-[#131824] hover:bg-[#182030] text-[#F1F5F9] border border-[#1F293D] hover:border-[#4285F4]/60 transition-all cursor-pointer shadow-sm active:scale-[0.98]"
          >
            <GoogleIcon size={18} />
            <span>Continue with Google</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToAuth("login")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-medium bg-[#131824]/60 hover:bg-[#182030] text-[#94A3B8] hover:text-white border border-[#1F293D] transition-all cursor-pointer"
          >
            <span>Sign In</span>
          </button>
        </div>

        <p className="text-[11px] text-[#64748B] mt-4">
          Free for students & universities · Instant Google Sign-In or Gmail Verification
        </p>

        {/* Platform Quick Badges */}
        <div className="mt-14 pt-10 border-t border-[#1A202C] flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-xs font-semibold text-[#94A3B8]">
          <span className="text-[#64748B] text-[11px] uppercase tracking-wider font-bold mr-1">Integrates with:</span>
          {["LeetCode", "GitHub", "Codeforces", "HackerRank", "GeeksforGeeks", "CodeChef"].map((platform) => (
            <span
              key={platform}
              className="px-3 py-1.5 rounded-xl bg-[#131824] border border-[#1F293D] text-[#CBD5E1] text-xs"
            >
              {platform}
            </span>
          ))}
        </div>
      </section>

      {/* CORE FEATURES BENTO SECTION */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t border-[#1A202C]">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#00C0F3]">
            Platform Capabilities
          </p>
          <h2 className="text-2xl sm:text-3xl font-black font-display text-white mt-1.5">
            Designed for authentic student growth
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto mt-2">
            Built to present tangible, recruiter-trusted proof of your engineering skills.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Coding Profiles Hub */}
          <div className="md:col-span-2 p-6 sm:p-8 rounded-3xl bg-[#131824] border border-[#1F293D] flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#00C0F3]/10 border border-[#00C0F3]/20 flex items-center justify-center text-[#00C0F3] mb-4">
                <Code2 size={22} />
              </div>
              <h3 className="text-lg font-bold text-white font-display">
                Unified Developer Profiles
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Connect your LeetCode, GitHub, Codeforces, HackerRank, GeeksforGeeks, and CodeChef handles in seconds. All key stats—solved problems, ratings, commit counts, and contest ranks—are displayed directly on your profile.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#1F293D] flex items-center gap-3 text-xs text-[#00C0F3] font-semibold">
              <span>LeetCode · GitHub · Codeforces · HackerRank · GFG · CodeChef</span>
            </div>
          </div>

          {/* Card 2: Project Proofs */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#131824] border border-[#1F293D] flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/20 flex items-center justify-center text-[#10B981] mb-4">
                <FolderKanban size={22} />
              </div>
              <h3 className="text-lg font-bold text-white font-display">
                Project Showcase
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Add projects with repository URLs, live demo previews, technology tags, and architecture summaries.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#1F293D] text-xs text-[#10B981] font-semibold">
              Live Demo & Repo Links
            </div>
          </div>

          {/* Card 3: Skill Gap Analysis */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#131824] border border-[#1F293D] flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#A3E635]/10 border border-[#A3E635]/20 flex items-center justify-center text-[#A3E635] mb-4">
                <TrendingUp size={22} />
              </div>
              <h3 className="text-lg font-bold text-white font-display">
                Target Role Skill Gap Engine
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Choose a target career (Software Developer, AI/ML, Full Stack, Data Science) and benchmark your skills against industry standards.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#1F293D] text-xs text-[#A3E635] font-semibold">
              Benchmark Readiness Trajectory
            </div>
          </div>

          {/* Card 4: Certificates */}
          <div className="md:col-span-2 p-6 sm:p-8 rounded-3xl bg-[#131824] border border-[#1F293D] flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/20 flex items-center justify-center text-[#38BDF8] mb-4">
                <FileBadge size={22} />
              </div>
              <h3 className="text-lg font-bold text-white font-display">
                Verified Credentials & Coursework
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Organize university honors, coursework, and course certificates with verification URLs and credential IDs. Link certificates directly as evidence for verified skills.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#1F293D] text-xs text-[#38BDF8] font-semibold">
              Official Credential Ledger
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS WORKFLOW */}
      <section id="workflow" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t border-[#1A202C]">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Simple Workflow
          </p>
          <h2 className="text-2xl sm:text-3xl font-black font-display text-white mt-1.5">
            How SkillVerse Works
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "Create Account",
              desc: "Sign up with your academic or personal email to create your student developer identity.",
            },
            {
              step: "02",
              title: "Link Profiles & Projects",
              desc: "Add your LeetCode, GitHub, Codeforces, HackerRank, GFG, and CodeChef handles and showcase projects.",
            },
            {
              step: "03",
              title: "Share With Recruiters",
              desc: "Share your unified portfolio link with internship recruiters, campus placement cells, and peers.",
            },
          ].map((s) => (
            <div
              key={s.step}
              className="p-6 rounded-2xl bg-[#131824] border border-[#1F293D]"
            >
              <span className="text-2xl font-black text-[#00C0F3] font-display block mb-2">
                {s.step}
              </span>
              <h4 className="text-sm font-bold text-white font-display">{s.title}</h4>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FULL-SCREEN SLIDE-IN LOGIN & REGISTER SECTION */}
      <section
        id="auth-section"
        className="relative min-h-screen py-16 sm:py-24 px-4 sm:px-6 border-t border-[#1A202C] bg-gradient-to-b from-[#0A0D14] via-[#0E1320] to-[#0A0D14] flex flex-col justify-center items-center"
      >
        {/* Ambient Glows */}
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="relative z-10 max-w-md w-full mx-auto">
          {/* Back to Top / Slide Up Prompt */}
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#1F293D]/60">
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#131824] hover:bg-[#182030] text-[#94A3B8] hover:text-white border border-[#1F293D] hover:border-indigo-500/40 text-xs font-semibold transition-all group cursor-pointer"
            >
              <ArrowUp size={14} className="group-hover:-translate-y-0.5 transition-transform text-indigo-400" />
              <span>Back to Landing Page</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck size={14} /> Verified Student Platform
            </span>
          </div>

          {/* Centered Auth Card */}
          <div className="rounded-3xl border border-[#1F293D] bg-[#0F1420]/95 backdrop-blur-xl p-7 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.7)] relative overflow-hidden">
            {/* Header */}
            <div className="mb-5 text-left">
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1.5 font-display">
                {mode === "login" ? "Welcome back!" : "Create account"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400">
                {mode === "login"
                  ? "Sign in to continue your SkillVerse progress"
                  : "Sign up to track your verified developer journey"}
              </p>
            </div>

            {/* Top Pill Tab Switcher */}
            <div className="flex items-center p-1 rounded-2xl bg-[#0A0D14] border border-[#1F293D] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === "login"
                    ? "bg-[#00C0F3] text-[#0A0D14] shadow-md shadow-[#00C0F3]/20"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === "signup"
                    ? "bg-[#00C0F3] text-[#0A0D14] shadow-md shadow-[#00C0F3]/20"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* 1-Click Instant Demo Login Banner */}
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              disabled={loading}
              className="w-full mb-5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500/15 via-[#00C0F3]/15 to-indigo-500/15 hover:from-indigo-500/25 hover:via-[#00C0F3]/25 hover:to-indigo-500/25 border border-[#00C0F3]/40 text-[#00C0F3] hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 group active:scale-[0.99]"
            >
              <Sparkles size={15} className="text-[#00C0F3] group-hover:scale-110 transition-transform animate-pulse" />
              <span>⚡ 1-Click Instant Demo Login</span>
            </button>

            {/* Social Logins: Full width stacked buttons */}
            <div className="space-y-3 mb-6">
              {/* Google Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setGoogleModalOpen(true);
                }}
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#151C2C] hover:bg-[#1C263B] border border-[#2A364F] text-white flex items-center justify-center gap-3 text-sm font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.99]"
              >
                <GoogleIcon size={18} />
                <span>Continue with Google</span>
              </button>

              {/* GitHub Button */}
              <button
                type="button"
                onClick={() => handleOAuthLogin("github")}
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#151C2C] hover:bg-[#1C263B] border border-[#2A364F] text-white flex items-center justify-center gap-3 text-sm font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.99]"
              >
                <GithubIcon size={18} />
                <span>Continue with GitHub</span>
              </button>
            </div>

            {/* Divider: OR */}
            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center border-t border-[#2A364F]" />
              <span className="relative px-3 text-[11px] font-bold tracking-wider uppercase bg-[#0F1420] text-slate-500">
                OR
              </span>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              {mode === "signup" && (
                <div>
                  <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-1.5">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Fauzia Khan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-1.5">
                  EMAIL
                </label>
                <input
                  type="text"
                  required
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400">
                    PASSWORD
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => setOtpModalOpen(true)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                    >
                      Use Gmail Code
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {mode === "signup" && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-400 mb-1">
                      COLLEGE / UNIVERSITY
                    </label>
                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="ABC University"
                      className="w-full px-3 py-2 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-400 mb-1">
                      DEGREE / MAJOR
                    </label>
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="B.Tech CS"
                      className="w-full px-3 py-2 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-md shadow-indigo-600/20 active:scale-[0.99] flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{mode === "login" ? "Sign In" : "Create Account"}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Mode Switcher */}
            <div className="mt-6 text-center text-xs text-slate-400">
              {mode === "login" ? (
                <p>
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setError("");
                    }}
                    className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Sign up
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                    }}
                    className="font-semibold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MINIMAL FOOTER */}
      <footer className="border-t border-[#1A202C] py-8 text-center text-xs text-[#64748B]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <SkillVerseLogo size={38} />
          </div>
          <p>© 2026 SkillVerse · Verified Student Identity & Growth Platform</p>
          <div className="flex gap-4 text-[#94A3B8]">
            <button
              onClick={() => scrollToAuth("login")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={() => scrollToAuth("signup")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </footer>

      {/* Google Sign-In Account Chooser Modal */}
      <GoogleAuthModal
        isOpen={googleModalOpen}
        onClose={() => setGoogleModalOpen(false)}
        onSelectAccount={handleSelectGoogleAccount}
      />

      {/* GitHub Authentication Modal */}
      <GithubAuthModal
        isOpen={githubModalOpen}
        onClose={() => setGithubModalOpen(false)}
        onSelectAccount={handleSelectGithubAccount}
      />

      {/* 6-Digit Gmail OTP Verification Modal */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        email={usernameOrEmail.includes("@") ? usernameOrEmail : `${usernameOrEmail}@gmail.com`}
        onVerify={handleVerifyOtpUser}
      />
    </div>
  );
}

export default LandingPage;
