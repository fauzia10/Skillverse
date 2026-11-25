import React from "react";
import { Search, Mic, Command, Bell, LogOut, User, Sparkles, ShieldCheck } from "lucide-react";

export function Header({ title, onNavigate, onLogout, profile, avatar, activePage, authUser }) {
  // Only YOU (Fauzia / admin) see the top Admin button
  const isOwner =
    authUser?.role === "admin" ||
    profile?.role === "admin" ||
    (authUser?.email && authUser.email.toLowerCase().includes("fauzia")) ||
    (profile?.email && profile.email.toLowerCase().includes("fauzia")) ||
    (authUser?.username && authUser.username.toLowerCase().includes("fauzia")) ||
    (profile?.githubUsername && profile.githubUsername.toLowerCase().includes("fauzia")) ||
    (profile?.name && profile.name.toLowerCase().includes("fauzia"));

  return (
    <header className="sticky top-0 z-30 bg-[#0A0D14]/90 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 border-b border-[#1F293D]/60 transition-all">
      {/* Left / Title or Search Pill */}
      <div className="flex-1 max-w-xl">
        {title ? (
          <h1 className="text-xl sm:text-2xl font-black text-[#F1F5F9] truncate font-display tracking-tight">
            {title}
          </h1>
        ) : (
          <div className="relative max-w-md w-full">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search skills, verified certificates, proofs…"
              className="w-full pl-9 pr-20 py-2 rounded-full border border-[#1F293D] bg-[#131824] text-xs placeholder:text-[#64748B] text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#00C0F3] focus:border-transparent transition-all shadow-sm"
            />
            {/* Keyboard shortcut & mic icon on right */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-[#64748B]">
              <span className="flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#182030] text-[#94A3B8] border border-[#232F47]">
                ⌘K
              </span>
              <button className="hover:text-[#F1F5F9] transition-colors p-0.5" title="Voice Search">
                <Mic size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Side: Quick Action, Admin Pill, Notifications & Sign Out */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Only rendered if logged in user is Fauzia / Owner */}
        {isOwner && (
          <button
            onClick={() => onNavigate("admin")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-xs ${
              activePage === "admin"
                ? "bg-[#FBBF24]/20 text-[#FBBF24] border-[#FBBF24]/40 shadow-sm"
                : "bg-[#131824] hover:bg-[#FBBF24]/10 text-[#FBBF24] border-[#1F293D] hover:border-[#FBBF24]/30"
            }`}
            title="Open Master Admin Console"
          >
            <ShieldCheck size={14} className="text-[#FBBF24]" />
            <span className="hidden sm:inline">Admin Console</span>
          </button>
        )}

        <button
          className="w-9 h-9 rounded-full bg-[#131824] border border-[#1F293D] hover:bg-[#182030] text-[#94A3B8] hover:text-[#F1F5F9] relative flex items-center justify-center shadow-sm transition-all"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#10B981] ring-2 ring-[#131824]" />
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131824] hover:bg-[#FB7185]/15 border border-[#1F293D] hover:border-[#FB7185]/30 text-xs font-bold text-[#94A3B8] hover:text-[#FB7185] transition-all cursor-pointer shadow-xs"
            title="Sign Out of SkillVerse"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  );
}

export default Header;
