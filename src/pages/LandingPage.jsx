import React from "react";
import {
  Code2,
  FolderKanban,
  FileBadge,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { SkillVerseLogo } from "../components/common/Logo";

export function LandingPage({ onOpenAuth }) {
  const scrollToAuth = (targetMode = "login") => {
    onOpenAuth?.(targetMode);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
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

        </div>

        <p className="text-[11px] text-[#64748B] mt-4">
          Free for students and universities. Create an account to get started.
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

      {/* MINIMAL FOOTER */}
      <footer className="border-t border-[#1A202C] py-8 text-center text-xs text-[#64748B]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <SkillVerseLogo size={38} />
          </div>
          <p>© 2026 SkillVerse · Verified Student Identity & Growth Platform</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
