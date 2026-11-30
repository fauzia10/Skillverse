import React, { useState, useEffect, useRef } from "react";
import { Mail, X, ArrowRight, AlertCircle } from "lucide-react";
import { SkillVerseLogo } from "../common/Logo";
import api from "../../services/api";

export function OtpVerificationModal({
  isOpen,
  onClose,
  email = "student@gmail.com",
  onVerify,
  purpose = "login",
  signupData = {},
}) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(60);
  const [loading, setLoading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState("");
  const inputRefs = useRef([]);

  // Send real OTP email when modal opens
  useEffect(() => {
    if (isOpen) {
      setOtp(["", "", "", "", "", ""]);
      setError("");
      setTimer(0);
      setEmailSent(false);
      setSendingEmail(true);

      api.auth
        .sendOtp(email, purpose)
        .then(() => {
          setEmailSent(true);
          setTimer(60);
        })
        .catch((err) => {
          setError(err.message || "Could not send a verification code. Please try again.");
        })
        .finally(() => {
          setSendingEmail(false);
          setTimeout(() => {
            if (inputRefs.current[0]) {
              inputRefs.current[0].focus();
            }
          }, 100);
        });
    }
  }, [isOpen, email, purpose]);

  // Resend countdown timer
  useEffect(() => {
    let interval = null;
    if (isOpen && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  if (!isOpen) return null;

  const handleChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, "");
    if (!cleanVal && value !== "") return;

    const newOtp = [...otp];
    newOtp[index] = cleanVal ? cleanVal[cleanVal.length - 1] : "";
    setOtp(newOtp);
    setError("");

    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((digit) => digit !== "")) {
      const entered = newOtp.join("");
      handleVerifyCode(entered);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < 6; i++) {
      newOtp[i] = pastedData[i] || "";
    }
    setOtp(newOtp);
    setError("");

    if (pastedData.length === 6) {
      handleVerifyCode(pastedData);
    } else {
      inputRefs.current[Math.min(pastedData.length, 5)]?.focus();
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setSendingEmail(true);
    setOtp(["", "", "", "", "", ""]);
    setError("");

    try {
      await api.auth.sendOtp(email, purpose);
      setEmailSent(true);
      setTimer(60);
    } catch (err) {
      setError(err.message || "Could not resend the verification code.");
    } finally {
      setSendingEmail(false);
      inputRefs.current[0]?.focus();
    }
  };

  const handleVerifyCode = async (codeToVerify) => {
    const entered = codeToVerify || otp.join("");
    if (entered.length < 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.auth.verifyOtp({ email, otp: entered, purpose, ...signupData });
      setLoading(false);
      onVerify({
        type: purpose === "signup" ? "credentials_signup" : "email_otp",
        id: res.user?.id,
        email: res.user?.email || email,
        name: res.user?.name || email.split("@")[0],
        username: res.user?.username || email.split("@")[0],
        provider: "Gmail Security Verification",
        token: res.token,
        profile: res.profile,
        avatar: res.avatar,
        college: res.user?.college || signupData.college,
        degree: res.user?.degree || signupData.degree,
      });
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.message || "Invalid verification code. Please check your inbox and try again.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto font-[Inter,sans-serif]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0A0D14]/85 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* OTP Card */}
      <div className="relative w-full max-w-md my-8 rounded-3xl bg-[#101522] border border-[#232F47] shadow-[0_24px_60px_rgba(0,0,0,0.8)] p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-200 text-left text-white">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#94A3B8] hover:text-white hover:bg-[#182030] transition-all cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Logo & Header */}
        <div className="flex items-center gap-3 mb-6">
          <SkillVerseLogo size={42} />
        </div>

        {/* Mail Icon & Header */}
        <div className="mb-5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mb-3 shadow-inner">
            <Mail size={22} />
          </div>
          <h2 className="text-xl font-bold font-display text-white">
            {sendingEmail ? "Sending your code…" : emailSent ? "Check your email" : "Could not send code"}
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {emailSent ? <>A sign-in code was sent to <strong className="text-indigo-400">{email}</strong>. Enter it below to {purpose === "signup" ? "verify your email and create your account" : "sign in"}.</> : sendingEmail ? <>Requesting a code for <strong className="text-indigo-400">{email}</strong>.</> : <>We couldn’t send a code to <strong className="text-indigo-400">{email}</strong>. Check the address and try again.</>}
          </p>
        </div>

        {/* Professional Inbox Notification Banner (Matching Image 2) */}
        <div
          className="mb-5 p-3.5 rounded-2xl bg-[#0A0D14] border border-indigo-500/40 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{sendingEmail ? "Sending email" : emailSent ? "Email sent" : "Email not sent"}</span>
            </div>
            <span className="text-[10px] text-indigo-400 font-semibold">
              EMAIL VERIFICATION
            </span>
          </div>
          <div className="text-[11px] text-slate-400 space-y-0.5 font-mono">
            <p className="text-slate-300 font-sans font-medium">A six-digit code expires in 10 minutes.</p>
            <p>
              {emailSent ? "Check your inbox and spam folder for the code:" : "Code status:"}{" "}
              <span className="font-bold text-white tracking-widest text-xs px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-500/40">
                {sendingEmail ? "Sending…" : emailSent ? "Check your inbox" : "Not sent"}
              </span>
            </p>
            {emailSent && <p className="text-[10px] text-slate-500 font-sans">This code expires in 10 minutes.</p>}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 6 Digit Inputs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 sm:gap-2.5">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                disabled={!emailSent || sendingEmail || loading}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={idx === 0 ? handlePaste : undefined}
                className="w-12 h-13 sm:w-13 sm:h-14 rounded-2xl bg-[#0A0D14] border border-[#232F47] focus:border-indigo-500 focus:bg-[#151C2C] text-center text-xl font-bold font-mono text-white focus:outline-none transition-all shadow-inner disabled:opacity-40 disabled:cursor-not-allowed"
              />
            ))}
          </div>

          {/* Submit Button */}
          <button
            type="button"
            disabled={!emailSent || sendingEmail || loading || otp.join("").length < 6}
            onClick={() => handleVerifyCode()}
            className="w-full py-3 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-all cursor-pointer shadow-md shadow-indigo-600/20 active:scale-[0.99] flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>{purpose === "signup" ? "Verify Email & Create Account" : "Verify & Sign In"}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>

        {/* Resend Code Footer */}
        <div className="mt-5 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
          <span>{sendingEmail ? "Sending code…" : emailSent ? "Didn't receive code?" : "Need a code?"}</span>
          <button
            type="button"
            disabled={timer > 0 || sendingEmail}
            onClick={handleResend}
            className={`font-semibold cursor-pointer ${
              timer > 0 || sendingEmail
                ? "text-slate-600 cursor-not-allowed"
                : "text-indigo-400 hover:text-indigo-300 hover:underline"
            }`}
          >
            {sendingEmail ? "Sending…" : timer > 0 ? `Resend in ${timer}s` : emailSent ? "Resend code" : "Try again"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OtpVerificationModal;

