// client/src/pages/ForgotPassword.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const ForgotPassword = () => {
  const { forgotPassword } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    const result = await forgotPassword(email);
    setIsSubmitting(false);

    if (result.success) {
      setIsSuccess(true);
      setSuccessMessage(result.message);
    } else {
      setError(result.error || "Unable to send reset link. Please try again.");
    }
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 bg-light-bg dark:bg-black text-light-main dark:text-white relative transition-colors duration-200 overflow-y-auto"
      style={{
        paddingTop: "max(16px, env(safe-area-inset-top, 16px))",
        paddingBottom: "max(16px, env(safe-area-inset-bottom, 16px))"
      }}
    >
      {/* Theme toggle */}
      <div className="absolute top-4 right-4 z-20" style={{ top: "max(16px, env(safe-area-inset-top, 16px))" }}>
        <button
          type="button"
          onClick={toggleTheme}
          className="min-w-[40px] min-h-[40px] p-2.5 rounded-full bg-light-surface dark:bg-[#121212] border border-light-border dark:border-[#262626] text-light-muted dark:text-[#A8A8A8] hover:text-light-main dark:hover:text-white transition-colors"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
          aria-label={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0095F6]" />}
        </button>
      </div>

      {/* Instagram two-card recovery stack */}
      <div className="w-full max-w-[350px] space-y-3 relative z-10 my-auto">
        <div className="bg-light-surface dark:bg-black sm:border border-light-border dark:border-[#262626] rounded-xl px-7 py-8 space-y-5">
          {/* Instagram-style Lock Emblem + Heading */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="w-16 h-16 rounded-full border-2 border-light-main dark:border-white flex items-center justify-center mb-1">
              <Lock className="w-7 h-7 stroke-[1.75]" />
            </div>
            <h1 className="text-base font-bold text-light-main dark:text-white">
              Trouble logging in?
            </h1>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8] leading-relaxed">
              Enter your email address and we&apos;ll send you a link to get back into your account.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[#FF3040] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isSuccess ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-[#1CD14F] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-light-main dark:text-white">
                  Reset link sent
                </h3>
                <p className="text-xs text-light-muted dark:text-[#A8A8A8] leading-relaxed">
                  {successMessage}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setEmail("");
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-light-received dark:bg-[#262626] hover:opacity-90 text-xs font-semibold text-light-main dark:text-white transition-colors"
                >
                  Try a different email
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-xs font-semibold transition-colors"
                >
                  Back to log in
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Email address"
                autoComplete="email"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-sm text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-[#0095F6]"
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center"
              >
                {isSubmitting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "Send login link"
                )}
              </button>

              <div className="flex items-center gap-3 my-2">
                <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-light-muted dark:text-[#A8A8A8]">
                  OR
                </span>
                <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
              </div>

              <div className="text-center">
                <Link
                  to="/register"
                  className="text-xs font-semibold text-light-main dark:text-white hover:opacity-80"
                >
                  Create new account
                </Link>
              </div>
            </form>
          )}
        </div>

        {/* Bottom Back-to-login card (Instagram style) */}
        <div className="bg-light-surface dark:bg-black sm:border border-light-border dark:border-[#262626] rounded-xl px-6 py-4 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0095F6] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to log in</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
