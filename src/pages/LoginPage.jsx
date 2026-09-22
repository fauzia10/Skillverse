import React, { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  User,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { GoogleIcon, GithubIcon } from "../components/common/PlatformIcons";
import { SkillVerseLogo } from "../components/common/Logo";
import { GoogleAuthModal } from "../components/auth/GoogleAuthModal";
import { GithubAuthModal } from "../components/auth/GithubAuthModal";
import { OtpVerificationModal } from "../components/auth/OtpVerificationModal";
import api from "../services/api";

export function LoginPage({ onLogin, onBackToLanding, initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode); // "login" | "signup"
  const [authMethod, setAuthMethod] = useState("password"); // "password" | "otp"
  const [showPassword, setShowPassword] = useState(false);

  // Form State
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

  const handleSendOtp = (e) => {
    if (e) e.preventDefault();
    if (!usernameOrEmail.trim()) {
      setError("Please enter your email to receive the code.");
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
      setError("Please enter your email or username.");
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
    try {
      if (mode === "signup") {
        const res = await api.auth.register({
          name: fullName.trim(),
          email: usernameOrEmail.includes("@")
            ? usernameOrEmail.trim()
            : `${usernameOrEmail.trim()}@university.edu`,
          username: usernameOrEmail.includes("@")
            ? usernameOrEmail.split("@")[0]
            : usernameOrEmail.trim(),
          password,
          college: college.trim(),
          degree: degree.trim(),
        });

        setLoading(false);
        if (onLogin) {
          onLogin({
            type: "credentials_signup",
            id: res.user?.id,
            username: res.user?.username || usernameOrEmail,
            email: res.user?.email || usernameOrEmail,
            name: res.user?.name || fullName,
            college: college || "",
            degree: degree || "",
            token: res.token,
            profile: res.profile,
          });
        }
      } else {
        const res = await api.auth.login({
          usernameOrEmail: usernameOrEmail.trim(),
          password,
        });

        setLoading(false);
        if (onLogin) {
          onLogin({
            type: "credentials_login",
            id: res.user?.id,
            username: res.user?.username,
            email: res.user?.email,
            name: res.user?.name,
            college: res.user?.college || "",
            degree: res.user?.degree || "",
            token: res.token,
            profile: res.profile,
            avatar: res.avatar,
          });
        }
      }
    } catch (err) {
      setLoading(false);
      if (err.isOffline) {
        onLogin({
          type: mode === "signup" ? "credentials_signup" : "credentials_login",
          username: usernameOrEmail.includes("@")
            ? usernameOrEmail.split("@")[0]
            : usernameOrEmail,
          email: usernameOrEmail.includes("@")
            ? usernameOrEmail
            : `${usernameOrEmail}@university.edu`,
          name:
            fullName ||
            (usernameOrEmail.includes("@")
              ? usernameOrEmail.split("@")[0]
              : usernameOrEmail) ||
            "Student Developer",
          college: college || "",
          degree: degree || "",
        });
      } else {
        setError(err.message || "Authentication failed. Please try again.");
      }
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
        });
      }
    } catch {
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
    } catch {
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
    onLogin({
      type: mode === "signup" ? "credentials_signup" : "email_otp",
      name: fullName || otpUser.name || "Student Developer",
      email: otpUser.email,
      username: otpUser.username,
      college: college || "",
      degree: degree || "",
      provider: "Gmail Security Verification",
    });
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-[#F1F5F9] flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-[Inter,sans-serif] relative overflow-hidden selection:bg-[#6366F1] selection:text-white">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[450px] h-[450px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[450px] h-[450px] bg-purple-600/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Header */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between z-10">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131824] hover:bg-[#182030] text-[#94A3B8] hover:text-white border border-[#1F293D] text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </button>
        )}
        <div className="ml-auto">
          <SkillVerseLogo size={42} />
        </div>
      </div>

      {/* Centered Login Card (DSA Tracker Form Style) */}
      <div className="w-full max-w-[430px] mx-auto my-auto py-8 z-10">
        <div className="bg-[#0F1420] border border-[#1E293B] rounded-3xl p-7 sm:p-9 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
          {/* Header */}
          <div className="mb-6 text-left">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              {mode === "login" ? "Welcome back!" : "Create account"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              {mode === "login"
                ? "Sign in to continue your SkillVerse progress"
                : "Sign up to track your verified developer journey"}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs animate-in fade-in">
              {error}
            </div>
          )}

          {/* Social Logins: Full width stacked buttons */}
          <div className="space-y-3 mb-6">
            {/* Google Button */}
            <button
              type="button"
              onClick={() => setGoogleModalOpen(true)}
              className="w-full py-3 px-4 rounded-xl bg-[#151C2C] hover:bg-[#1C263B] border border-[#2A364F] text-white flex items-center justify-center gap-3 text-sm font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <GoogleIcon size={18} />
              <span>Continue with Google</span>
            </button>

            {/* GitHub Button */}
            <button
              type="button"
              onClick={() => setGithubModalOpen(true)}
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

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {/* Full Name in Signup */}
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

            {/* Email Field */}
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

            {/* Password Field */}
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

            {/* Extra fields in signup */}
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
                    placeholder="e.g. Stanford / IIT"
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
                    placeholder="e.g. B.Tech CS"
                    className="w-full px-3 py-2 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-indigo-500 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Primary Action Button */}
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

          {/* Toggle between Login and Signup */}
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

      {/* Footer */}
      <div className="w-full max-w-5xl mx-auto text-center text-[11px] text-slate-500 z-10">
        SkillVerse Verified Student Platform · SSL Encrypted
      </div>

      {/* Google Sign-In 1-Tap Account Chooser Modal */}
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
        email={
          usernameOrEmail.includes("@")
            ? usernameOrEmail
            : `${usernameOrEmail}@gmail.com`
        }
        onVerify={handleVerifyOtpUser}
      />
    </div>
  );
}

export default LoginPage;
