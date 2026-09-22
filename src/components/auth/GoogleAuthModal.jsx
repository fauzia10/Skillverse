import React, { useState, useEffect } from "react";
import { X, ArrowRight, UserCircle2, Mail, User } from "lucide-react";
import { GoogleIcon } from "../common/PlatformIcons";

export function GoogleAuthModal({ isOpen, onClose, onSelectAccount }) {
  const [showManualInput, setShowManualInput] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedUserEmail, setSelectedUserEmail] = useState("");
  const [error, setError] = useState("");

  // Authentic Google Accounts matching Image 1
  const googleAccounts = [
    {
      name: "fauzia Khan",
      email: "fauziakhan7266@gmail.com",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=fauzia_cat&backgroundColor=38bdf8",
      customBadge: (
        <div className="w-8 h-8 rounded-full bg-[#38BDF8] flex items-center justify-center text-white text-base shadow-sm">
          🐱
        </div>
      ),
    },
    {
      name: "student",
      email: "student7266@gmail.com",
      avatar: "https://api.dicebear.com/7.x/initials/svg?seed=student&backgroundColor=5D4037",
      customBadge: (
        <div className="w-8 h-8 rounded-full bg-[#5D4037] text-white flex items-center justify-center font-medium text-sm shadow-sm">
          s
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (isOpen) {
      setError("");
      setLoading(false);
      setShowManualInput(false);
      setSelectedUserEmail("");
    }
  }, [isOpen]);

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (account) => {
    setSelectedUserEmail(account.email);
    setLoading(true);
    setError("");

    setTimeout(() => {
      setLoading(false);
      onSelectAccount({
        type: "google",
        name: account.name,
        email: account.email,
        username: account.email.split("@")[0],
        avatar: account.avatar,
        provider: "Google Identity Services",
      });
      onClose();
    }, 400);
  };

  const handleManualSubmit = (e) => {
    if (e) e.preventDefault();
    const cleanEmail = customEmail.trim();
    if (!cleanEmail) {
      setError("Please enter your Google email address.");
      return;
    }

    const fullEmail = cleanEmail.includes("@") ? cleanEmail : `${cleanEmail}@gmail.com`;
    const inferredName =
      customName.trim() ||
      fullEmail
        .split("@")[0]
        .replace(/[._]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const newAccount = {
      name: inferredName,
      email: fullEmail,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(inferredName)}&backgroundColor=4285F4`,
    };

    handleSelect(newAccount);
  };

  const hostname = window.location.hostname || "localhost:5173";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto font-['Google_Sans',-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,sans-serif]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Official Google Account Chooser (Image 1 replica) */}
      <div className="relative w-full max-w-[680px] rounded-[28px] bg-white text-[#1F1F1F] shadow-[0_24px_70px_rgba(0,0,0,0.3)] border border-[#E0E0E0] p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-200 text-left">
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-5 right-5 p-2 rounded-full text-[#5F6368] hover:text-[#1F1F1F] hover:bg-[#F1F3F4] transition-all cursor-pointer"
          title="Close (Esc)"
        >
          <X size={18} />
        </button>

        {/* Top Header: Google G Icon + Sign in with Google */}
        <div className="flex items-center gap-2.5 pb-6 border-b border-[#E0E0E0] mb-6">
          <GoogleIcon size={20} />
          <span className="text-sm font-medium text-[#444746]">
            Sign in with Google
          </span>
        </div>

        {loading ? (
          <div className="py-14 text-center space-y-4">
            <div className="inline-block w-9 h-9 border-3 border-[#1A73E8] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-medium text-[#1F1F1F]">
              Signing in as <strong className="text-[#1A73E8]">{selectedUserEmail}</strong>...
            </p>
          </div>
        ) : !showManualInput ? (
          /* Two Column Layout (Image 1) */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            {/* Left Column: Heading & target domain */}
            <div className="pr-2">
              <h2 className="text-3xl sm:text-[34px] font-normal text-[#1F1F1F] leading-tight mb-2 tracking-tight">
                Choose an account
              </h2>
              <p className="text-sm text-[#1F1F1F]">
                to continue to{" "}
                <span className="text-[#1A73E8] font-medium">{hostname}</span>
              </p>
            </div>

            {/* Right Column: Account list */}
            <div className="space-y-0 divide-y divide-[#E0E0E0] border-t sm:border-t-0 border-[#E0E0E0]">
              {googleAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleSelect(acc)}
                  className="w-full flex items-center gap-3.5 py-3.5 px-3 rounded-xl hover:bg-[#F2F2F2] transition-colors text-left cursor-pointer group"
                >
                  <div className="shrink-0">{acc.customBadge}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-[#1F1F1F] truncate leading-snug">
                      {acc.name}
                    </h4>
                    <p className="text-xs text-[#444746] truncate leading-normal">
                      {acc.email}
                    </p>
                  </div>
                </button>
              ))}

              {/* Use Another Account Button */}
              <button
                type="button"
                onClick={() => setShowManualInput(true)}
                className="w-full flex items-center gap-3.5 py-3.5 px-3 rounded-xl hover:bg-[#F2F2F2] transition-colors text-left cursor-pointer text-[#1F1F1F]"
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-[#5F6368]">
                  <UserCircle2 size={24} />
                </div>
                <span className="text-sm font-medium">Use another account</span>
              </button>
            </div>
          </div>
        ) : (
          /* Manual Google Account Input Form */
          <form onSubmit={handleManualSubmit} className="space-y-4 max-w-md mx-auto py-2">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 text-xs border border-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#444746] mb-1.5">
                Google Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5F6368]">
                  <Mail size={16} />
                </div>
                <input
                  type="email"
                  autoFocus
                  required
                  value={customEmail}
                  onChange={(e) => {
                    setCustomEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="name@gmail.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#747775] focus:border-[#1A73E8] text-sm text-[#1F1F1F] placeholder-[#747775] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#444746] mb-1.5">
                Display Name (Optional)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5F6368]">
                  <User size={16} />
                </div>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Fauzia Khan"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#747775] focus:border-[#1A73E8] text-sm text-[#1F1F1F] placeholder-[#747775] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={() => setShowManualInput(false)}
                className="text-xs font-medium text-[#1A73E8] hover:underline cursor-pointer"
              >
                &larr; Back to account list
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <span>Continue</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default GoogleAuthModal;
