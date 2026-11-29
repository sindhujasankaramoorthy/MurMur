// client/src/pages/Register.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  User,
  Mail,
  Lock,
  ArrowRight,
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
import { useTheme } from "../context/ThemeContext";

const Register = () => {
  const { register } = useAuth();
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

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const passwordsMismatch = confirmPassword && password !== confirmPassword;
  const isPasswordLongEnough = password.length >= 6;

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!username.trim() || username.trim().length < 3) {
      setErrorMessage("Username must be at least 3 characters long.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!isPasswordLongEnough) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    if (!termsAccepted) {
      setErrorMessage("You must accept the Terms and Conditions to proceed.");
      return;
    }

    setIsLoading(true);
    const result = await register({
      fullName,
      username,
      email,
      password,
      termsAccepted
    });
    setIsLoading(false);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setErrorMessage(result.error || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-light-bg dark:bg-dark-bg text-light-main dark:text-dark-main relative selection:bg-secondary selection:text-light-main transition-colors duration-300 py-10">
      {/* Theme Toggle Button */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={toggleTheme}
          className="p-3 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft hover:shadow-soft-md text-light-muted dark:text-dark-muted hover:text-primary transition-all flex items-center gap-2 text-xs font-semibold"
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>

      {/* Decorative ambient background glows */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-primary/10 dark:bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-secondary/30 dark:bg-secondary/15 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface rounded-3xl p-8 sm:p-10 border border-light-border dark:border-dark-border shadow-soft-lg relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 rounded-full overflow-hidden shadow-soft mx-auto">
            <img src="/favicon.png" alt="murmur" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
              Create your account
            </h1>
            <p className="text-xs text-light-muted dark:text-dark-muted font-medium mt-1">
              Join MurMur to connect with your favorite people
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="Alex Rivera"
                required
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Unique Username
            </label>
            <div className="relative">
              <span className="text-sm font-bold text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                @
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="alex_rivera"
                required
                className="w-full pl-9 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
            </div>
            {username && (
              <span className="text-[11px] text-light-muted dark:text-dark-muted block mt-1 ml-1">
                Your handle will be: <b className="text-primary">@{username}</b>
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="alex.rivera@murmur.app"
                required
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="At least 6 characters"
                required
                className="w-full pl-11 pr-11 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border border-light-border dark:border-dark-border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-primary p-1"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-light-muted dark:text-dark-muted">
                Confirm Password
              </label>
              {passwordsMatch && (
                <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 stroke-[3]" /> Passwords match
                </span>
              )}
              {passwordsMismatch && (
                <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
                  <X className="w-3.5 h-3.5 stroke-[3]" /> Passwords do not match
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="Re-enter your password"
                required
                className={`w-full pl-11 pr-11 py-3 rounded-2xl bg-light-bg dark:bg-dark-sidebar border text-sm text-light-main dark:text-dark-main placeholder:text-light-muted focus:outline-none focus:ring-2 transition-all ${
                  passwordsMismatch
                    ? "border-rose-400 focus:ring-rose-400"
                    : passwordsMatch
                    ? "border-emerald-400 focus:ring-emerald-400"
                    : "border-light-border dark:border-dark-border focus:ring-primary/40 focus:border-primary"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-light-muted hover:text-primary p-1"
                title={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-start pt-1">
            <input
              id="terms-check"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                if (errorMessage) setErrorMessage("");
              }}
              className="w-4 h-4 mt-0.5 rounded border-light-border dark:border-dark-border text-primary focus:ring-primary cursor-pointer"
            />
            <label
              htmlFor="terms-check"
              className="ml-2.5 text-xs text-light-muted dark:text-dark-muted font-medium select-none cursor-pointer leading-relaxed"
            >
              I agree to the{" "}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="font-bold text-primary underline hover:opacity-80"
              >
                Terms and Conditions
              </button>{" "}
              and Privacy Policy
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-soft transition-all transform active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Create MurMur Account</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-light-muted dark:text-dark-muted pt-2 border-t border-light-border/60 dark:border-dark-border/60">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-primary hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>

      {/* Terms and Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-light-surface dark:bg-dark-surface rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-light-border dark:border-dark-border shadow-soft-lg space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-light-main dark:text-dark-main">
                Terms and Conditions
              </h3>
            </div>

            <div className="text-xs text-light-muted dark:text-dark-muted space-y-3 leading-relaxed">
              <p>
                Welcome to MurMur. By accessing or using our application, you agree to be bound by these Terms of Service.
              </p>
              <h4 className="font-bold text-light-main dark:text-dark-main pt-1">
                1. Private Messaging & Content
              </h4>
              <p>
                MurMur is designed for friendly, private direct communication. Users are responsible for all media and messages shared in their private chats.
              </p>
              <h4 className="font-bold text-light-main dark:text-dark-main pt-1">
                2. Privacy & Security
              </h4>
              <p>
                Your privacy is of utmost importance. Conversations are protected and stored according to strict security protocols.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(true);
                  setShowTermsModal(false);
                }}
                className="px-5 py-2.5 rounded-2xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft transition-all"
              >
                I Understand & Agree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
