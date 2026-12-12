// client/src/pages/Register.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Check,
  X,
  AlertCircle,
  Sun,
  Moon,
  FileText
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import OTPVerification from "./OTPVerification";
import { useTheme } from "../context/ThemeContext";
import { warmUpBackend } from "../api/client";

const Register = () => {
  const { initRegistration } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [otpSession, setOtpSession] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    warmUpBackend();
  }, []);

  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const passwordsMismatch = confirmPassword && password !== confirmPassword;
  const isPasswordLongEnough = password.length >= 6;

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim()) { setErrorMessage("Please enter your full name."); return; }
    if (!username.trim() || username.trim().length < 3) { setErrorMessage("Username must be at least 3 characters long."); return; }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErrorMessage("Please enter a valid email address."); return; }
    if (!isPasswordLongEnough) { setErrorMessage("Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setErrorMessage("Passwords do not match."); return; }
    if (!termsAccepted) { setErrorMessage("You must accept the Terms and Conditions to proceed."); return; }

    setIsLoading(true);
    const result = await initRegistration({ fullName, username, email, password, termsAccepted });
    setIsLoading(false);

    if (result.success) {
      setOtpSession({
        sessionToken: result.sessionToken,
        maskedEmail:  result.maskedEmail,
        expiresAt:    result.expiresAt,
        displayName:  fullName.trim()
      });
    } else {
      setErrorMessage(result.error || "Registration failed. Please try again.");
    }
  };

  if (otpSession) {
    return (
      <OTPVerification
        sessionToken={otpSession.sessionToken}
        maskedEmail={otpSession.maskedEmail}
        expiresAt={otpSession.expiresAt}
        displayName={otpSession.displayName}
        onBack={() => setOtpSession(null)}
        onSuccess={() => navigate("/setup-profile", { replace: true })}
      />
    );
  }

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 bg-light-bg dark:bg-black text-light-main dark:text-white transition-colors duration-200 relative overflow-y-auto"
      style={{
        paddingTop: "max(24px, env(safe-area-inset-top, 24px))",
        paddingBottom: "max(24px, env(safe-area-inset-bottom, 24px))"
      }}
    >
      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-20" style={{ top: "max(16px, env(safe-area-inset-top, 16px))" }}>
        <button
          type="button"
          onClick={toggleTheme}
          className="min-w-[40px] min-h-[40px] p-2.5 rounded-full bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white transition-colors"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0095F6]" />}
        </button>
      </div>

      <div className="w-full max-w-[350px] space-y-3 relative z-10 my-auto">
        <div className="bg-light-surface dark:bg-black sm:border border-light-border dark:border-[#262626] rounded-xl px-7 py-8 space-y-5">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="font-wordmark text-[42px] leading-none text-light-main dark:text-white tracking-wide">
              MurMur
            </h1>
            <p className="text-sm font-semibold text-light-muted dark:text-[#A8A8A8] leading-snug">
              Sign up to message and connect with your friends.
            </p>
          </div>

          {/* Google sign-up */}
          <a
            href={`${import.meta.env.VITE_API_URL || "/api"}/auth/google`}
            className="flex items-center justify-center gap-2.5 w-full py-2.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-sm font-semibold text-white transition-colors"
          >
            <svg width="17" height="17" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" className="bg-white rounded-full p-0.5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
            Continue with Google
          </a>

          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
            <span className="text-[11px] text-light-muted dark:text-[#A8A8A8] font-semibold">OR</span>
            <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
          </div>

          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[#FF3040] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-2.5">
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (errorMessage) setErrorMessage(""); }}
              placeholder="Email address"
              required
              className="w-full px-3.5 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666]"
            />

            <input
              type="text"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); if (errorMessage) setErrorMessage(""); }}
              placeholder="Full Name"
              required
              className="w-full px-3.5 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666]"
            />

            <div>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="Username"
                required
                className="w-full px-3.5 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666]"
              />
              {username && (
                <span className="text-[11px] text-light-muted dark:text-[#A8A8A8] block mt-1">
                  Handle: <b className="text-[#0095F6]">@{username}</b>
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errorMessage) setErrorMessage(""); }}
                placeholder="Password (min. 6 characters)"
                required
                className="w-full px-3.5 pr-10 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main dark:hover:text-white p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); if (errorMessage) setErrorMessage(""); }}
                  placeholder="Confirm password"
                  required
                  className={`w-full px-3.5 pr-10 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none ${
                    passwordsMismatch
                      ? "border-[#FF3040]"
                      : passwordsMatch
                      ? "border-[#1CD14F]"
                      : "border-light-border dark:border-[#363636] focus:border-neutral-400 dark:focus:border-[#666666]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-light-main dark:hover:text-white p-1"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordsMatch && (
                <span className="text-[11px] font-semibold text-[#1CD14F] flex items-center gap-1 mt-1">
                  <Check className="w-3 h-3 stroke-[3]" /> Passwords match
                </span>
              )}
              {passwordsMismatch && (
                <span className="text-[11px] font-semibold text-[#FF3040] flex items-center gap-1 mt-1">
                  <X className="w-3 h-3 stroke-[3]" /> Passwords do not match
                </span>
              )}
            </div>

            <div className="flex items-start pt-1.5">
              <input
                id="terms-check"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => { setTermsAccepted(e.target.checked); if (errorMessage) setErrorMessage(""); }}
                className="w-4 h-4 mt-0.5 rounded accent-[#0095F6] cursor-pointer"
              />
              <label htmlFor="terms-check" className="ml-2 text-xs text-light-muted dark:text-[#A8A8A8] select-none cursor-pointer leading-relaxed">
                I agree to the{" "}
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="font-semibold text-[#0095F6] hover:underline"
                >
                  Terms and Conditions
                </button>{" "}
                and Privacy Policy
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 text-white text-sm font-semibold transition-all active:scale-[0.99] flex items-center justify-center"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                "Sign up"
              )}
            </button>
          </form>
        </div>

        {/* Bottom Login Box */}
        <div className="bg-light-surface dark:bg-black sm:border border-light-border dark:border-[#262626] rounded-xl py-5 px-6 text-center">
          <p className="text-sm text-light-main dark:text-[#F5F5F5]">
            Have an account?{" "}
            <Link to="/login" className="font-semibold text-[#0095F6] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>

      {/* Terms and Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-light-surface dark:bg-[#262626] rounded-2xl max-w-lg w-full p-6 border border-light-border dark:border-[#363636] shadow-soft-lg space-y-4 max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#0095F6]/15 text-[#0095F6]">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-light-main dark:text-white">
                Terms and Conditions
              </h3>
            </div>

            <div className="text-xs text-light-muted dark:text-[#A8A8A8] space-y-3 leading-relaxed">
              <p>Welcome to MurMur. By accessing or using our application, you agree to be bound by these Terms of Service.</p>
              <h4 className="font-bold text-light-main dark:text-white pt-1">1. Private Messaging &amp; Content</h4>
              <p>MurMur is designed for friendly, private direct communication. Users are responsible for all media and messages shared in their private chats.</p>
              <h4 className="font-bold text-light-main dark:text-white pt-1">2. Privacy &amp; Security</h4>
              <p>Your privacy is of utmost importance. Conversations are protected and stored according to strict security protocols.</p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => { setTermsAccepted(true); setShowTermsModal(false); }}
                className="px-5 py-2.5 rounded-lg bg-[#0095F6] text-white text-xs font-semibold hover:bg-[#1877F2] transition-all"
              >
                I Understand &amp; Agree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
