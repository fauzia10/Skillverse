import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  Trash2,
  CheckCircle2,
  Zap,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Link as LinkIcon,
  Award,
} from "lucide-react";
import { Card } from "../components/common/Card";
import { SectionHeading } from "../components/common/SectionHeading";
import { TextField, TextArea, PrimaryButton, SecondaryButton } from "../components/common/FormControls";
import { COURSEWORK, DEFAULT_AVATAR } from "../data/mockData";
import {
  detectPlatform,
  extractUsername,
  buildPlatformUrl,
  fetchGitHubProfile,
  fetchGitHubFullData,
  fetchLeetCodeProfile,
  fetchCodeforcesProfile,
  fetchHackerRankProfile,
  fetchGfgProfile,
  fetchCodeChefProfile,
  autoSyncAllCodingProfiles,
} from "../utils/platformFetcher";
import {
  GithubIcon,
  LeetCodeIcon,
  CodeforcesIcon,
  HackerRankIcon,
  GfgIcon,
  CodeChefIcon,
} from "../components/common/PlatformIcons";

export function ProfilePage({ profile, setProfile, avatar, setAvatar, showToast }) {
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [syncingStatus, setSyncingStatus] = useState({});
  const fileRef = useRef(null);

  // Keep local form in sync if external profile changes
  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (file) setAvatar(URL.createObjectURL(file));
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Background fetch for a single platform when user finishes typing/pasting
  const handlePlatformInputBlur = async (platform, value) => {
    if (!value || !value.trim()) return;

    const handle = extractUsername(value, platform);
    if (!handle) return;

    setSyncingStatus((prev) => ({ ...prev, [platform]: "syncing" }));

    try {
      let updated = { ...form };
      if (platform === "github") {
        const res = await fetchGitHubFullData(handle);
        if (res.success) {
          updated.githubUsername = res.username;
          updated.github = res.url;
          updated.githubRepos = res.repos;
          updated.githubContributions = res.totalCommits || res.contributions;
          if (res.bio && !updated.bio) updated.bio = res.bio;
        }
      } else if (platform === "leetcode") {
        const res = await fetchLeetCodeProfile(handle);
        if (res.success) {
          updated.leetcodeUsername = res.username;
          updated.leetcode = res.url;
          updated.leetcodeSolved = res.totalSolved;
          updated.leetcodeRating = res.rating;
          updated.leetcodeEasy = res.easySolved;
          updated.leetcodeMedium = res.mediumSolved;
          updated.leetcodeHard = res.hardSolved;
        }
      } else if (platform === "codeforces") {
        const res = await fetchCodeforcesProfile(handle);
        if (res.success) {
          updated.codeforcesHandle = res.handle;
          updated.codeforces = res.url;
          updated.codeforcesRating = res.rating;
          updated.codeforcesRank = res.rank;
        }
      } else if (platform === "hackerrank") {
        const res = await fetchHackerRankProfile(handle);
        if (res.success) {
          updated.hackerrankUsername = res.username;
          updated.hackerrank = res.url;
          updated.hackerrankStars = res.stars;
          updated.hackerrankBadges = res.badges;
        }
      } else if (platform === "gfg") {
        const res = await fetchGfgProfile(handle);
        if (res.success) {
          updated.gfgUsername = res.username;
          updated.gfg = res.url;
          updated.gfgSolved = res.solved;
          updated.gfgRank = res.rank;
        }
      } else if (platform === "codechef") {
        const res = await fetchCodeChefProfile(handle);
        if (res.success) {
          updated.codechefHandle = res.handle;
          updated.codechef = res.url;
          updated.codechefStars = res.stars;
          updated.codechefRating = res.rating;
          updated.codechefDiv = res.div;
        }
      }
      setForm(updated);
      setSyncingStatus((prev) => ({ ...prev, [platform]: "synced" }));
    } catch {
      setSyncingStatus((prev) => ({ ...prev, [platform]: "ready" }));
    }
  };

  // Main Save: Automatically synchronizes all coding profiles in the background before saving
  const handleSave = async () => {
    setSaving(true);
    try {
      // Auto-sync all attached coding profiles concurrently in the background
      const { updatedProfile, syncedPlatforms } = await autoSyncAllCodingProfiles(form);
      setForm(updatedProfile);
      setProfile(updatedProfile);

      if (syncedPlatforms.length > 0) {
        showToast(`Profile saved & live metrics synced for: ${syncedPlatforms.join(", ")} 🚀`);
      } else {
        showToast("Profile changes saved successfully.");
      }
    } catch (err) {
      setProfile(form);
      showToast("Profile saved.");
    } finally {
      setSaving(false);
    }
  };

  const platformsConfig = [
    {
      id: "github",
      name: "GitHub",
      icon: GithubIcon,
      accentColor: "#00C0F3",
      tag: "Open Source Code",
      value: form.github || (form.githubUsername ? `https://github.com/${form.githubUsername}` : ""),
      placeholder: "e.g. https://github.com/your-username or your-username",
      onChange: (val) => {
        const user = extractUsername(val, "github");
        setForm((prev) => ({
          ...prev,
          github: val,
          githubUsername: user,
        }));
      },
      statsSummary: form.githubUsername
        ? `${form.githubRepos || 0} Repos · ${form.githubContributions || 0} Commits`
        : null,
    },
    {
      id: "leetcode",
      name: "LeetCode",
      icon: LeetCodeIcon,
      accentColor: "#FFA116",
      tag: "DSA & Problem Solving",
      value: form.leetcode || (form.leetcodeUsername ? `https://leetcode.com/u/${form.leetcodeUsername}` : ""),
      placeholder: "e.g. https://leetcode.com/u/your-handle or your-handle",
      onChange: (val) => {
        const user = extractUsername(val, "leetcode");
        setForm((prev) => ({
          ...prev,
          leetcode: val,
          leetcodeUsername: user,
        }));
      },
      statsSummary: form.leetcodeUsername
        ? `${form.leetcodeSolved || 0} Solved · Rating ${form.leetcodeRating || 0}`
        : null,
    },
    {
      id: "codeforces",
      name: "Codeforces",
      icon: CodeforcesIcon,
      accentColor: "#1F8ACB",
      tag: "Competitive Contests",
      value: form.codeforces || (form.codeforcesHandle ? `https://codeforces.com/profile/${form.codeforcesHandle}` : ""),
      placeholder: "e.g. https://codeforces.com/profile/your-handle or your-handle",
      onChange: (val) => {
        const user = extractUsername(val, "codeforces");
        setForm((prev) => ({
          ...prev,
          codeforces: val,
          codeforcesHandle: user,
        }));
      },
      statsSummary: form.codeforcesHandle
        ? `${form.codeforcesRating || 0} Rating (${form.codeforcesRank || "Unranked"})`
        : null,
    },
    {
      id: "hackerrank",
      name: "HackerRank",
      icon: HackerRankIcon,
      accentColor: "#10B981",
      tag: "Verified Problem Solving Badges",
      value: form.hackerrank || (form.hackerrankUsername ? `https://hackerrank.com/profile/${form.hackerrankUsername}` : ""),
      placeholder: "e.g. https://hackerrank.com/profile/your-handle or your-handle",
      onChange: (val) => {
        const user = extractUsername(val, "hackerrank");
        setForm((prev) => ({
          ...prev,
          hackerrank: val,
          hackerrankUsername: user,
        }));
      },
      statsSummary: form.hackerrankUsername
        ? `${form.hackerrankStars || "5★"} Stars · ${form.hackerrankBadges || 0} Badges`
        : null,
    },
    {
      id: "gfg",
      name: "GeeksforGeeks",
      icon: GfgIcon,
      accentColor: "#34D399",
      tag: "Practice & POTD",
      value: form.gfg || (form.gfgUsername ? `https://auth.geeksforgeeks.org/user/${form.gfgUsername}` : ""),
      placeholder: "e.g. https://auth.geeksforgeeks.org/user/your-handle or your-handle",
      onChange: (val) => {
        const user = extractUsername(val, "gfg");
        setForm((prev) => ({
          ...prev,
          gfg: val,
          gfgUsername: user,
        }));
      },
      statsSummary: form.gfgUsername
        ? `${form.gfgSolved || 0} Solved · Rank #${form.gfgRank || 0}`
        : null,
    },
    {
      id: "codechef",
      name: "CodeChef",
      icon: CodeChefIcon,
      accentColor: "#F59E0B",
      tag: "Rated Coding Contests",
      value: form.codechef || (form.codechefHandle ? `https://codechef.com/users/${form.codechefHandle}` : ""),
      placeholder: "e.g. https://codechef.com/users/your-handle or your-handle",
      onChange: (val) => {
        const user = extractUsername(val, "codechef");
        setForm((prev) => ({
          ...prev,
          codechef: val,
          codechefHandle: user,
        }));
      },
      statsSummary: form.codechefHandle
        ? `${form.codechefStars || "3★"} Stars · Rating ${form.codechefRating || 0}`
        : null,
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile Header & Personal Details */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="text-center">
            <img
              src={avatar}
              alt="Profile"
              className="w-24 h-24 rounded-3xl object-cover border-2 border-[#2A3754] shadow-md mb-3 ring-2 ring-[#00C0F3]/20"
            />
            <div className="flex gap-2 justify-center flex-wrap">
              <SecondaryButton onClick={() => fileRef.current?.click()} className="!px-3 !py-1.5 text-xs">
                <Camera size={13} /> {avatar.includes("blob:") ? "Change Photo" : "Upload Photo"}
              </SecondaryButton>
              {avatar.includes("blob:") && (
                <button
                  onClick={() => setAvatar(DEFAULT_AVATAR)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-2xl text-xs text-[#FB7185] hover:bg-[#36121C] transition-colors cursor-pointer"
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhoto} />
            <p className="text-[11px] text-[#94A3B8] mt-2 max-w-[160px]">Upload a JPG, PNG, or WebP image.</p>
          </div>

          <div className="flex-1 w-full grid sm:grid-cols-2 gap-x-4">
            <TextField label="Full name" value={form.name || ""} onChange={set("name")} />
            <TextField label="College / University" value={form.college || ""} onChange={set("college")} />
            <TextField label="Degree" value={form.degree || ""} onChange={set("degree")} />
            <TextField label="Department" value={form.department || ""} onChange={set("department")} />
            <TextField label="Current year / semester" value={form.year || ""} onChange={set("year")} />
            <TextField label="Location" value={form.location || ""} onChange={set("location")} />
            <TextField label="Email" type="email" value={form.email || ""} onChange={set("email")} />
            <TextField label="LinkedIn Profile URL" value={form.linkedin || ""} onChange={set("linkedin")} placeholder="https://linkedin.com/in/..." />
          </div>
        </div>
        <TextArea label="Short professional introduction" rows={3} value={form.bio || ""} onChange={set("bio")} className="mt-2" />
      </Card>

      {/* Academic Details */}
      <Card className="p-6 sm:p-8">
        <SectionHeading title="Academic Details & Coursework" />
        <div className="grid sm:grid-cols-2 gap-x-4">
          <TextField label="CGPA / Grade" value={form.cgpa || ""} onChange={set("cgpa")} />
        </div>
        <div className="mb-4">
          <span className="block text-xs font-bold text-[#F1F5F9] uppercase tracking-wider mb-2">Relevant coursework</span>
          <div className="flex flex-wrap gap-2">
            {COURSEWORK.map((c) => (
              <span key={c} className="px-3.5 py-1.5 rounded-full text-xs bg-[#0D2D3E] text-[#00C0F3] font-bold border border-[#164863]">
                {c}
              </span>
            ))}
          </div>
        </div>
        <TextArea label="Academic achievements" rows={2} value={form.achievements || ""} onChange={set("achievements")} />
      </Card>

      {/* Developer & Coding Profiles with Automatic Background Fetching */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <SectionHeading title="Developer & Coding Profiles" />
            <p className="text-xs text-[#94A3B8] -mt-2">
              Attach your profile links or usernames below. Live verified statistics (repos, commits, problems solved, contest ratings, rank) are <strong>automatically fetched in the background</strong> when you save.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#00C0F3]/10 border border-[#00C0F3]/25 text-[#00C0F3] text-xs font-semibold shrink-0">
            <Zap size={14} className="animate-pulse" />
            <span>Auto-Sync Active</span>
          </div>
        </div>

        {/* Platform Input Cards */}
        <div className="space-y-4">
          {platformsConfig.map((p) => {
            const Icon = p.icon;
            const status = syncingStatus[p.id];
            return (
              <div
                key={p.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#131824] border border-[#232F47] hover:border-[#2F3E5D] transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: `${p.accentColor}18`,
                        borderColor: `${p.accentColor}40`,
                        color: p.accentColor,
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <span>{p.name}</span>
                        <span className="text-[10px] text-[#94A3B8] font-normal">({p.tag})</span>
                      </h4>
                    </div>
                  </div>

                  {/* Status Indicator */}
                  {status === "syncing" ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#00C0F3] bg-[#00C0F3]/10 px-2.5 py-1 rounded-lg">
                      <RefreshCw size={12} className="animate-spin" />
                      <span>Syncing metrics in background...</span>
                    </span>
                  ) : p.statsSummary ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 px-2.5 py-0.5 rounded-lg font-medium">
                      <CheckCircle2 size={12} />
                      <span>Live Data: {p.statsSummary}</span>
                    </span>
                  ) : null}
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B]">
                    <LinkIcon size={15} />
                  </div>
                  <input
                    type="text"
                    value={p.value}
                    onChange={(e) => p.onChange(e.target.value)}
                    onBlur={(e) => handlePlatformInputBlur(p.id, e.target.value)}
                    placeholder={p.placeholder}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0D14] border border-[#1F293D] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Advanced Override Section */}
        <div className="mt-5 pt-4 border-t border-[#1F293D]">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
          >
            {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{showAdvanced ? "Hide detailed metric overrides" : "Show detailed metric overrides (Optional)"}</span>
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4 animate-in fade-in duration-200">
              {/* GitHub detailed */}
              <div className="p-4 rounded-xl bg-[#0A0D14] border border-[#1F293D]">
                <p className="text-xs font-bold text-[#00C0F3] mb-2">GitHub Manual Overrides</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Public Repos" type="number" value={form.githubRepos || ""} onChange={set("githubRepos")} />
                  <TextField label="Annual Contributions / Commits" type="number" value={form.githubContributions || ""} onChange={set("githubContributions")} />
                </div>
              </div>

              {/* LeetCode detailed */}
              <div className="p-4 rounded-xl bg-[#0A0D14] border border-[#1F293D]">
                <p className="text-xs font-bold text-[#FFA116] mb-2">LeetCode Manual Overrides</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Total Solved" type="number" value={form.leetcodeSolved || ""} onChange={set("leetcodeSolved")} />
                  <TextField label="Contest Rating" type="number" value={form.leetcodeRating || ""} onChange={set("leetcodeRating")} />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <TextField label="Easy" type="number" value={form.leetcodeEasy || ""} onChange={set("leetcodeEasy")} />
                  <TextField label="Medium" type="number" value={form.leetcodeMedium || ""} onChange={set("leetcodeMedium")} />
                  <TextField label="Hard" type="number" value={form.leetcodeHard || ""} onChange={set("leetcodeHard")} />
                </div>
              </div>

              {/* Codeforces detailed */}
              <div className="p-4 rounded-xl bg-[#0A0D14] border border-[#1F293D]">
                <p className="text-xs font-bold text-[#1F8ACB] mb-2">Codeforces Manual Overrides</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Contest Rating" type="number" value={form.codeforcesRating || ""} onChange={set("codeforcesRating")} />
                  <TextField label="Rank Title" value={form.codeforcesRank || ""} onChange={set("codeforcesRank")} />
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Save Action Buttons */}
      <div className="flex gap-3 pb-6">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00C0F3] to-[#38BDF8] hover:from-[#38BDF8] hover:to-[#00C0F3] text-[#0A0D14] text-xs font-bold shadow-[0_4px_20px_rgba(0,192,243,0.3)] transition-all cursor-pointer disabled:opacity-50 active:scale-98"
        >
          {saving ? (
            <>
              <RefreshCw size={15} className="animate-spin" />
              <span>Syncing & Saving in Background...</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={16} />
              <span>Save Changes</span>
            </>
          )}
        </button>

        <SecondaryButton onClick={() => setForm(profile)} disabled={saving}>
          Cancel
        </SecondaryButton>
      </div>
    </div>
  );
}

export default ProfilePage;
