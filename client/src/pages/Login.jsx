// client/src/pages/Login.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  AlertCircle,
  Sun,
  Moon,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { warmUpBackend } from "../api/client";

const Login = () => {
  const { login, oauthError } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const wasDeleted = new URLSearchParams(window.location.search).get("deleted") === "true";

  const remembered = localStorage.getItem("murmur-remembered-identifier") || "";

  const [identifier, setIdentifier]     = useState(remembered);
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe]     = useState(true);
  const [isLoading, setIsLoading]       = useState(false);
  const [slowNotice, setSlowNotice]     = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    !oauthError ? ""
      : oauthError === "email_exists"
        ? "This Google email isn't verified, so it can't be linked to your existing account. Sign in with your email and password."
        : "Google sign-in failed. Please try again."
  );

  // Wake up sleeping backend immediately when Login screen renders
  useEffect(() => {
    warmUpBackend();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setSlowNotice(false);
      return;
    }
    const timer = setTimeout(() => setSlowNotice(true), 2500);
    return () => clearTimeout(timer);
  }, [isLoading]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    if (!identifier.trim()) { setErrorMessage("Please enter your email address or username."); return; }
    if (!password)           { setErrorMessage("Please enter your password."); return; }
    if (password.length < 6) { setErrorMessage("Password must be at least 6 characters."); return; }

    setIsLoading(true);
    const result = await login({ identifier, password, rememberMe });
    setIsLoading(false);

    if (result.success) {
      navigate(result.user?.onboardingCompleted ? "/dashboard" : "/onboarding", { replace: true });
    } else {
      setErrorMessage(result.error || "Login failed. Please check your credentials.");
    }
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 bg-light-bg dark:bg-black text-light-main dark:text-white transition-colors duration-200 relative overflow-y-auto"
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

      {/* Instagram two-card auth stack */}
      <div className="w-full max-w-[350px] space-y-3 relative z-10 my-auto">
        {/* Main Login Card */}
        <div className="bg-light-surface dark:bg-black sm:dark:bg-[#000000] sm:border border-light-border dark:border-[#262626] rounded-xl px-7 py-9">
          {/* Wordmark + App badge */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-16 h-16 rounded-full p-[2.5px] insta-gradient mb-3 shadow-soft">
              <div className="w-full h-full rounded-full p-[2px] bg-light-surface dark:bg-black overflow-hidden">
                <img src="/favicon.png" alt="MurMur" className="w-full h-full rounded-full object-cover bg-black" />
              </div>
            </div>
            <h1 className="font-wordmark text-[44px] leading-none text-light-main dark:text-white tracking-wide">
              MurMur
            </h1>
            <p className="text-xs text-light-muted dark:text-[#A8A8A8] mt-2">
              Your people. Your conversations.
            </p>
          </div>

          {wasDeleted && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-medium flex items-center gap-2">
              <UserCheck className="w-4 h-4 flex-shrink-0" />
              Your account has been permanently deleted.
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[#FF3040] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-2.5">
            <input
              type="text"
              value={identifier}
              onChange={(e) => { setIdentifier(e.target.value); if (errorMessage) setErrorMessage(""); }}
              placeholder="Username or email"
              autoComplete="username"
              required
              className="w-full px-3.5 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666] transition-colors"
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errorMessage) setErrorMessage(""); }}
                placeholder="Password"
                autoComplete="current-password"
                required
                className="w-full px-3.5 pr-12 py-2.5 rounded-md bg-light-bg dark:bg-[#121212] border border-light-border dark:border-[#363636] text-base md:text-xs text-light-main dark:text-white placeholder:text-light-muted dark:placeholder:text-[#8E8E8E] focus:outline-none focus:border-neutral-400 dark:focus:border-[#666666] transition-colors"
              />
              {password.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-light-main dark:text-white hover:opacity-70 px-1 py-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 pb-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-[#0095F6] cursor-pointer"
                />
                <span className="text-xs text-light-muted dark:text-[#A8A8A8]">Keep me signed in</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 text-white text-sm font-semibold transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                "Log in"
              )}
            </button>

            {slowNotice && (
              <p className="text-[11px] text-center text-light-muted dark:text-[#A8A8A8] animate-pulse pt-1">
                Waking up server &amp; signing you in…
              </p>
            )}
          </form>

          {/* OR divider */}
          <div className="flex items-center gap-4 my-5">
            <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
            <span className="text-[11px] text-light-muted dark:text-[#A8A8A8] font-semibold tracking-wider">OR</span>
            <div className="flex-1 h-px bg-light-border dark:bg-[#262626]" />
          </div>

          {/* Google button */}
          <a
            href={`${import.meta.env.VITE_API_URL || "/api"}/auth/google`}
            className="flex items-center justify-center gap-2.5 w-full py-2.5 rounded-lg border border-light-border dark:border-[#262626] bg-light-bg dark:bg-[#121212] hover:bg-black/5 dark:hover:bg-[#1C1C1E] text-sm font-semibold text-light-main dark:text-white transition-colors"
          >
            <svg width="17" height="17" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
            Continue with Google
          </a>

          <div className="text-center mt-5">
            <Link to="/forgot-password" className="text-xs text-[#0095F6] hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        {/* Bottom Sign-Up Box (classic Instagram layout) */}
        <div className="bg-light-surface dark:bg-black sm:border border-light-border dark:border-[#262626] rounded-xl py-5 px-6 text-center">
          <p className="text-sm text-light-main dark:text-[#F5F5F5]">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-[#0095F6] hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
