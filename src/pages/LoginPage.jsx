import React, { useState, useEffect } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  User,
  ShieldCheck,
} from "lucide-react";
import { GoogleIcon } from "../components/common/PlatformIcons";
import { SkillVerseLogo } from "../components/common/Logo";
import { OtpVerificationModal } from "../components/auth/OtpVerificationModal";
import api from "../services/api";

export function LoginPage({ onLogin, onBackToLanding, initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode); // "login" | "signup"
  // Lead with the immediate password flow. Email codes require a configured
  // delivery provider and can be offered as a secondary option.
  const [emailMethod, setEmailMethod] = useState("password"); // "code" | "password"
  const [showPassword, setShowPassword] = useState(false);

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
        const providerName = provider === "github" ? "GitHub" : "Google";
        const setup = provider === "google" && providers.googleCallbackUrl
          ? ` Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the server environment, and register this exact Authorized redirect URI in Google Cloud: ${providers.googleCallbackUrl}`
          : " Please use email sign-in or contact the app administrator.";
        setError(`${providerName} sign-in is not configured yet.${setup}`);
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
      setError("Please enter your email address.");
      return;
    }
    if ((mode === "signup" || (mode === "login" && emailMethod === "password")) && !password) {
      setError("Please enter your password.");
      return;
    }
    if (mode === "signup" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameOrEmail.trim())) {
      setError("Enter a valid email address so we can verify it.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (mode === "login" && emailMethod === "code") {
      handleSendOtp();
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
      <div className="w-full max-w-[460px] mx-auto my-auto py-8 z-10">
        <div className="relative overflow-hidden bg-[#0F1420]/95 border border-[#26334A] rounded-[28px] p-6 sm:p-9 shadow-[0_28px_90px_rgba(0,0,0,0.55)] transition-all">
          <div className="absolute -top-24 -right-20 h-52 w-52 rounded-full bg-[#00C0F3]/10 blur-3xl pointer-events-none" />

          <div className="relative mb-7 text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] font-semibold text-emerald-300 mb-5">
              <ShieldCheck size={14} />
              <span>Secure sign-in</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white mb-2 font-display">
              {mode === "login" ? "Sign in to SkillVerse" : "Create your account"}
            </h1>
            <p className="text-sm leading-6 text-[#9AA9BD]">
              {mode === "login"
                ? "Use your SkillVerse password or continue with Google."
                : "Verify your email to create a SkillVerse account."}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 text-left">
              <span>{error}</span>
            </div>
          )}

          {/* Supported identity provider: real Google OAuth redirect */}
          <div className="relative">
            <button
              type="button"
              onClick={() => startProviderLogin("google")}
              disabled={Boolean(providerLoading)}
              className="w-full min-h-12 py-3 px-4 rounded-xl bg-white hover:bg-slate-100 border border-white text-[#172033] flex items-center justify-center gap-3 text-sm font-semibold transition-all cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.2)] disabled:opacity-60 disabled:cursor-wait"
              aria-label="Continue with Google"
            >
              <GoogleIcon size={18} />
              <span>{providerLoading === "google" ? "Connecting securely…" : "Continue with Google"}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-[#26334A]" />
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#71819A]">or sign in with email</span>
            <div className="h-px flex-1 bg-[#26334A]" />
          </div>

          {mode === "login" && (
            <div className="grid grid-cols-2 gap-2 p-1 mb-5 rounded-xl border border-[#26334A] bg-[#0B111D]" aria-label="Email sign-in method">
              <button
                type="button"
                onClick={() => { setEmailMethod("password"); setError(""); }}
                aria-pressed={emailMethod === "password"}
                className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${emailMethod === "password" ? "bg-[#153448] text-[#62DDF8] border border-[#00C0F3]/30" : "text-[#94A3B8] hover:text-white"}`}
              >Email + password</button>
              <button
                type="button"
                onClick={() => { setEmailMethod("code"); setError(""); }}
                aria-pressed={emailMethod === "code"}
                className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${emailMethod === "code" ? "bg-[#153448] text-[#62DDF8] border border-[#00C0F3]/30" : "text-[#94A3B8] hover:text-white"}`}
              >Email code</button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {/* Full Name in Signup */}
            {mode === "signup" && (
              <div>
                <label htmlFor="login-full-name" className="block text-xs font-semibold text-[#C1CDDD] mb-2">
                  FULL NAME
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    id="login-full-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Fauzia Khan"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-[#0B111D] border border-[#2A364F] focus:border-[#00C0F3] focus:ring-2 focus:ring-[#00C0F3]/15 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email / Username */}
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#C1CDDD] mb-2">
                EMAIL ADDRESS
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="email"
                  id="login-email"
                  required
                  autoComplete="email"
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-[#0B111D] border border-[#2A364F] focus:border-[#00C0F3] focus:ring-2 focus:ring-[#00C0F3]/15 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password is needed for password login and account creation only. */}
            {(mode === "signup" || emailMethod === "password") && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#C1CDDD]">
                  PASSWORD
                </label>
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type={showPassword ? "text" : "password"}
                  id="login-password"
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#0B111D] border border-[#2A364F] focus:border-[#00C0F3] focus:ring-2 focus:ring-[#00C0F3]/15 text-sm text-white placeholder-[#64748B] focus:outline-none transition-colors"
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
            )}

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
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B111D] border border-[#2A364F] focus:border-[#00C0F3] text-sm text-white placeholder-[#64748B] focus:outline-none"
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
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B111D] border border-[#2A364F] focus:border-[#00C0F3] text-sm text-white placeholder-[#64748B] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode === "login" && emailMethod === "password" && (
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center gap-2 text-[11px] text-[#8494AA]">
                <Lock size={13} className="text-emerald-300" />
                <span>Use the password you set for SkillVerse</span>
              </div>
            </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 py-3 rounded-xl font-bold text-sm bg-[#00C0F3] hover:bg-[#38BDF8] text-[#07111A] transition-all cursor-pointer shadow-md shadow-[#00C0F3]/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-wait"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-[#0A0D14] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
              <span>{mode === "signup" ? "Create Account" : emailMethod === "code" ? "Email me a sign-in code" : "Sign in securely"}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-[#26334A] bg-[#0B111D]/80 px-3.5 py-3 flex items-start gap-2.5 text-left">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-300" />
            <p className="text-[11px] leading-5 text-[#8FA0B7]">
              {mode === "login"
                ? emailMethod === "code"
                  ? "We’ll send a one-time code to your email. You must already have a SkillVerse account to sign in."
                  : "Enter the password you created for SkillVerse. Your Google account password is not used here."
                : "Email verification is required before your account is created."}
            </p>
          </div>
        </div>
      </div>

      <div className="pb-4 text-center text-xs text-[#8494AA] z-10">
        {mode === "login" ? "New to SkillVerse?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => {
            const nextMode = mode === "login" ? "signup" : "login";
            setMode(nextMode);
            setEmailMethod(nextMode === "login" ? "password" : "code");
            setError("");
          }}
          className="font-semibold text-[#56D7F6] hover:text-white underline underline-offset-4"
        >{mode === "login" ? "Create an account" : "Sign in"}</button>
      </div>

      {/* Clean Footer */}
      <footer className="w-full max-w-5xl mx-auto text-center text-[11px] text-[#64748B] z-10 flex items-center justify-center gap-2">
        <ShieldCheck size={14} className="text-emerald-400" />
        <span>Google sign-in or your SkillVerse email and password</span>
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

