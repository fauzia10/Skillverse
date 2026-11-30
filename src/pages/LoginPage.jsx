import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { GoogleIcon, GithubIcon } from "../components/common/PlatformIcons";
import { SkillVerseLogo } from "../components/common/Logo";
import { OtpVerificationModal } from "../components/auth/OtpVerificationModal";
import api from "../services/api";

export function LoginPage({ onLogin, onBackToLanding, initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode); // "login" | "signup"
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Form State
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [providerLoading, setProviderLoading] = useState("");

  const startProviderLogin = async (provider) => {
    setError("");
    setProviderLoading(provider);
    try {
      const providers = await api.auth.providers();
      if (!providers[provider]) {
        setError(`${provider === "github" ? "GitHub" : "Google"} sign-in is not configured yet. Please use email sign-in or contact the app administrator.`);
        setProviderLoading("");
        return;
      }
      window.location.assign(`/api/auth/${provider}`);
    } catch (providerError) {
      setError(providerError.message || "Could not connect to the sign-in service. Please try again.");
      setProviderLoading("");
    }
  };

  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode]);

  const handleSendOtp = (e) => {
    if (e) e.preventDefault();
    const cleanEmail = usernameOrEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter the account email address to receive a verification code.");
      return;
    }
    setError("");
    setOtpModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!usernameOrEmail.trim()) {
      setError("Please enter your email or username.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (mode === "signup" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameOrEmail.trim())) {
      setError("Enter a valid email address so we can verify it.");
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (mode === "signup") {
      setError("");
      setOtpModalOpen(true);
      return;
    }

    setLoading(true);

    try {
      const res = await api.auth.login({
        usernameOrEmail: usernameOrEmail.trim(),
        password,
      });

      if (onLogin) {
        onLogin({
          type: "credentials_login",
          id: res.user?.id,
          username: res.user?.username || usernameOrEmail,
          email: res.user?.email || usernameOrEmail,
          name: res.user?.name || "Student Developer",
          college: res.user?.college || "",
          degree: res.user?.degree || "",
          token: res.token,
          profile: res.profile,
          avatar: res.avatar,
        });
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || "Sign-in failed. Check your email and password.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpUser = (otpUser) => {
    if (!otpUser?.token) return;
    onLogin({
      type: mode === "signup" ? "credentials_signup" : "email_otp",
      id: otpUser.id,
      name: fullName || otpUser.name,
      email: otpUser.email,
      username: otpUser.username,
      college: college || otpUser.college || "",
      degree: degree || otpUser.degree || "",
      provider: "Email OTP Verification",
      token: otpUser.token,
      profile: otpUser.profile,
      avatar: otpUser.avatar,
    });
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-[#F1F5F9] flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-[Inter,sans-serif] relative overflow-hidden">
      {/* Subtle background ambient glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#00C0F3]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navigation Header */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between z-10">
        {onBackToLanding ? (
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131824] hover:bg-[#182030] text-[#94A3B8] hover:text-white border border-[#1F293D] text-xs font-semibold transition-all cursor-pointer shadow-sm group"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform text-[#00C0F3]" />
            <span>Back to Home</span>
          </button>
        ) : (
          <div />
        )}
        <div className="flex items-center">
          <SkillVerseLogo size={38} />
        </div>
      </header>

      {/* Centered Modern Login / Sign Up Card */}
      <div className="w-full max-w-[440px] mx-auto my-auto py-6 z-10">
        <div className="bg-[#0F1420] border border-[#1E293B] rounded-3xl p-6 sm:p-8 shadow-2xl transition-all">
          
          {/* Top Pill Tab Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-[#0A0D14] border border-[#1F293D] mb-6">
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

          {/* Clean Card Title */}
          <div className="mb-5 text-left">
            <h1 className="text-2xl font-black tracking-tight text-white mb-1 font-display">
              {mode === "login" ? "Welcome Back" : "Join SkillVerse"}
            </h1>
            <p className="text-xs text-[#94A3B8]">
              {mode === "login"
                ? "Enter your credentials to access your verified portfolio"
                : "Create your student identity and start building your proof ledger"}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 text-left">
              <span>{error}</span>
            </div>
          )}

          {/* Social Logins */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              type="button"
              onClick={() => startProviderLogin("google")}
              disabled={Boolean(providerLoading)}
              className="py-2.5 px-3 rounded-xl bg-[#151C2C] hover:bg-[#1C263B] border border-[#2A364F] hover:border-[#4285F4]/60 text-white flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <GoogleIcon size={16} />
              <span>{providerLoading === "google" ? "Connecting…" : "Google"}</span>
            </button>

            <button
              type="button"
              onClick={() => startProviderLogin("github")}
              disabled={Boolean(providerLoading)}
              className="py-2.5 px-3 rounded-xl bg-[#151C2C] hover:bg-[#1C263B] border border-[#2A364F] hover:border-slate-400 text-white flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <GithubIcon size={16} />
              <span>{providerLoading === "github" ? "Connecting…" : "GitHub"}</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-4 text-center">
            <div className="absolute inset-0 flex items-center border-t border-[#1F293D]" />
            <span className="relative px-3 text-[10px] font-bold tracking-wider uppercase bg-[#0F1420] text-[#64748B]">
              OR WITH EMAIL
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
            {/* Full Name in Signup */}
            {mode === "signup" && (
              <div>
                <label className="block text-[11px] font-bold text-[#94A3B8] mb-1">
                  FULL NAME
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Fauzia Khan"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email / Username */}
            <div>
              <label className="block text-[11px] font-bold text-[#94A3B8] mb-1">
                {mode === "signup" ? "EMAIL ADDRESS" : "EMAIL OR USERNAME"}
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type={mode === "signup" ? "email" : "text"}
                  required
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-[#94A3B8]">
                  PASSWORD
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="text-[11px] text-[#00C0F3] hover:underline cursor-pointer"
                  >
                    Email OTP Code
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#64748B] hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Signup extra fields */}
            {mode === "signup" && (
              <div className="grid grid-cols-2 gap-3 pt-0.5">
                <div>
                  <label className="block text-[10px] font-bold text-[#94A3B8] mb-1">
                    COLLEGE
                  </label>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. Stanford / IIT"
                    className="w-full px-3 py-2 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#94A3B8] mb-1">
                    DEGREE / MAJOR
                  </label>
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="e.g. B.Tech CS"
                    className="w-full px-3 py-2 rounded-xl bg-[#151C2C] border border-[#2A364F] focus:border-[#00C0F3] text-xs text-white placeholder-[#64748B] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-[#94A3B8] hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded bg-[#151C2C] border-[#2A364F] text-[#00C0F3] focus:ring-0 cursor-pointer"
                />
                <span className="text-[11px]">Remember me</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-xs bg-[#00C0F3] hover:bg-[#38BDF8] text-[#0A0D14] transition-all cursor-pointer shadow-md shadow-[#00C0F3]/25 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-[#0A0D14] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{mode === "login" ? "Sign In to Dashboard" : "Create Account"}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* Toggle between Login and Signup */}
          <div className="mt-5 text-center text-xs text-[#94A3B8]">
            {mode === "login" ? (
              <p>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className="font-bold text-[#00C0F3] hover:underline cursor-pointer"
                >
                  Create one now
                </button>
              </p>
            ) : (
              <p>
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className="font-bold text-[#00C0F3] hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Clean Footer */}
      <footer className="w-full max-w-5xl mx-auto text-center text-[11px] text-[#64748B] z-10 flex items-center justify-center gap-2">
        <ShieldCheck size={14} className="text-emerald-400" />
        <span>SkillVerse Verified Student Platform · 256-bit Security</span>
      </footer>

      {/* OTP Modal */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        email={usernameOrEmail.trim()}
        onVerify={handleVerifyOtpUser}
        purpose={mode === "signup" ? "signup" : "login"}
        signupData={{ name: fullName.trim(), password, college: college.trim(), degree: degree.trim() }}
      />
    </div>
  );
}

export default LoginPage;
