// client/src/pages/Login.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Sun,
  Moon,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const Login = () => {
  const { login } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const wasDeleted = params.get("deleted") === "true";

  // Handle Google OAuth redirect: /login?google_token=JWT[&new=1]
  useEffect(() => {
    const googleToken = params.get("google_token");
    const googleError = params.get("google_error");
    if (googleError) {
      setErrorMessage(
        googleError === "email_exists"
          ? "An account with this email already exists. Please sign in with email and password."
          : "Google sign-in failed. Please try again."
      );
      return;
    }
    if (googleToken) {
      localStorage.setItem("murmur-token", googleToken);
      localStorage.setItem("murmur-auth-session", "true");
      const isNew = params.get("new") === "1";
      window.location.replace(isNew ? "/setup-profile" : "/dashboard");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remembered = localStorage.getItem("murmur-remembered-identifier") || "";

  const [identifier, setIdentifier]   = useState(remembered);
  const [password, setPassword]       = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe]   = useState(true);
  const [isLoading, setIsLoading]     = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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
      navigate(result.user?.onboardingCompleted ? "/dashboard" : "/onboarding");
    } else {
      setErrorMessage(result.error || "Login failed. Please check your credentials.");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-light-bg dark:bg-dark-bg transition-colors duration-300 relative">
      {/* Theme toggle */}
      <div className="absolute top-5 right-5 z-20">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft text-light-muted dark:text-dark-muted hover:text-primary transition-all"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-primary" />}
        </button>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-light-surface dark:bg-dark-surface rounded-3xl p-8 shadow-soft-lg border border-light-border dark:border-dark-border relative z-10">

        {/* Logo + heading */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-20 h-20 rounded-full overflow-hidden mb-5 shadow-soft ring-4 ring-primary/10">
            <img src="/favicon.png" alt="MurMur" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-extrabold text-light-main dark:text-dark-main leading-snug">
            Hi! It's great to have<br />you here.
          </h1>
          <p className="text-sm text-light-muted dark:text-dark-muted mt-2">
            Enter your details below to access the platform.
          </p>
        </div>

        {/* Deleted banner */}
        {wasDeleted && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <UserCheck className="w-4 h-4 flex-shrink-0" />
            Your account has been permanently deleted.
          </div>
        )}

        {/* Error */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {errorMessage}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-light-main dark:text-dark-main mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => { setIdentifier(e.target.value); if (errorMessage) setErrorMessage(""); }}
                placeholder="Enter your email"
                required
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-semibold text-light-main dark:text-dark-main mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errorMessage) setErrorMessage(""); }}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {/* Forgot password below input, right-aligned */}
            <div className="flex justify-between items-center mt-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-light-border dark:border-dark-border text-primary focus:ring-primary cursor-pointer"
                />
                <span className="text-xs text-light-muted dark:text-dark-muted">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                Oops... I forgot my password
              </Link>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-soft transition-all active:scale-[0.98] flex items-center justify-center mt-2"
          >
            {isLoading
              ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : "Log In"
            }
          </button>
        </form>

        {/* OR divider */}
        <div className="flex items-center gap-3 mt-2">
          <div className="flex-1 h-px bg-light-border dark:bg-dark-border" />
          <span className="text-xs text-light-muted dark:text-dark-muted font-medium">OR</span>
          <div className="flex-1 h-px bg-light-border dark:bg-dark-border" />
        </div>

        {/* Google button */}
        <a
          href={`${import.meta.env.VITE_API_URL || "/api"}/auth/google`}
          className="flex items-center justify-center gap-3 w-full py-3 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface hover:bg-light-bg dark:hover:bg-dark-bg text-sm font-semibold text-light-main dark:text-dark-main transition-colors shadow-soft"
        >
          {/* Official Google "G" logo */}
          <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            <path fill="none" d="M0 0h48v48H0z"/>
          </svg>
          Continue with Google
        </a>

        {/* Footer */}
        <p className="text-center text-sm text-light-muted dark:text-dark-muted mt-2">
          Don't have an account yet?{" "}
          <Link to="/register" className="font-bold text-primary hover:underline">
            Create one!
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
