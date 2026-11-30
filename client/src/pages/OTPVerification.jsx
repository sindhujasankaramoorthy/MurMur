// client/src/pages/OTPVerification.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Mail, ArrowLeft, RefreshCw, ShieldCheck, AlertCircle,
  CheckCircle2, Clock, Sun, Moon
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const RESEND_COOLDOWN = 60; // seconds

const OTPVerification = ({ sessionToken, maskedEmail, expiresAt, displayName, onBack, onSuccess }) => {
  const { verifyOTP, resendOTP } = useAuth();
  const { toggleTheme, isDark } = useTheme();

  const [digits, setDigits]           = useState(Array(6).fill(""));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError]             = useState("");
  const [locked, setLocked]           = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(null);

  // 5-minute OTP expiry countdown
  const [otpSecsLeft, setOtpSecsLeft]     = useState(() => {
    if (!expiresAt) return 300;
    return Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000));
  });

  // 60-second resend cooldown
  const [resendCooldown, setResendCooldown] = useState(0);

  const inputRefs = useRef([]);

  // ── OTP expiry timer ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (otpSecsLeft <= 0) return;
    const id = setInterval(() => setOtpSecsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [otpSecsLeft]);

  // ── Resend cooldown timer ─────────────────────────────────────────────────────
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  // Focus first input on mount
  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  const fmtSecs = (s) => {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  };

  // ── Digit input handlers ──────────────────────────────────────────────────────
  const handleChange = (index, value) => {
    // Allow only a single digit
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setError("");

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits]; next[index] = ""; setDigits(next);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        const next = [...digits]; next[index - 1] = ""; setDigits(next);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === "Enter") {
      handleSubmit();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const next = Array(6).fill("");
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next);
    setError("");
    const focusIdx = Math.min(text.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (isVerifying || locked) return;
    const otp = digits.join("");
    if (otp.length < 6) {
      setError("Please enter all 6 digits.");
      return;
    }
    if (otpSecsLeft <= 0) {
      setError("Your verification code has expired. Please request a new one.");
      return;
    }

    setIsVerifying(true);
    setError("");

    const result = await verifyOTP({ sessionToken, otp });
    setIsVerifying(false);

    if (result.success) {
      onSuccess();
    } else {
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();

      if (result.locked || result.expired) {
        setLocked(true);
        setError(result.error);
      } else {
        setError(result.error || "Incorrect code. Please try again.");
        if (result.attemptsLeft !== null) setAttemptsLeft(result.attemptsLeft);
      }
    }
  }, [digits, sessionToken, verifyOTP, otpSecsLeft, isVerifying, locked, onSuccess]);

  // ── Resend ────────────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (isResending || resendCooldown > 0 || locked) return;

    setIsResending(true);
    setError("");

    const result = await resendOTP({ sessionToken });
    setIsResending(false);

    if (result.success) {
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
      setResendCooldown(RESEND_COOLDOWN);
      setAttemptsLeft(null);
      if (result.expiresAt) {
        setOtpSecsLeft(Math.max(0, Math.round((new Date(result.expiresAt) - Date.now()) / 1000)));
      }
    } else {
      setError(result.error || "Could not resend. Please try again.");
    }
  };

  const filled  = digits.filter(Boolean).length;
  const isReady = filled === 6 && !locked && otpSecsLeft > 0;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-light-bg dark:bg-dark-bg text-light-main dark:text-dark-main relative transition-colors duration-300">

      {/* Theme toggle */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={toggleTheme}
          className="p-3 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-soft hover:shadow-soft-md text-light-muted dark:text-dark-muted hover:text-primary transition-all flex items-center gap-2 text-xs font-semibold"
        >
          {isDark
            ? <><Sun className="w-4 h-4 text-amber-400" /><span className="hidden sm:inline">Light</span></>
            : <><Moon className="w-4 h-4 text-primary" /><span className="hidden sm:inline">Dark</span></>
          }
        </button>
      </div>

      {/* Ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-primary/10 dark:bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-secondary/30 dark:bg-secondary/15 blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm bg-light-surface dark:bg-dark-surface rounded-3xl p-8 sm:p-10 border border-light-border dark:border-dark-border shadow-soft-lg relative z-10 space-y-6">

        {/* Back + header */}
        <div className="space-y-5">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Change email
          </button>

          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-full overflow-hidden shadow-soft mx-auto">
              <img src="/favicon.png" alt="PingUp" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
                Verify your email
              </h1>
              <p className="text-xs text-light-muted dark:text-dark-muted mt-1 leading-relaxed">
                We sent a 6-digit code to
                <br />
                <span className="font-bold text-primary">{maskedEmail}</span>
              </p>
            </div>
          </div>
        </div>

        {/* OTP expiry timer */}
        {!locked && (
          <div className={`flex items-center justify-center gap-1.5 text-xs font-semibold ${
            otpSecsLeft <= 60 && otpSecsLeft > 0
              ? "text-amber-500"
              : otpSecsLeft === 0
              ? "text-rose-500"
              : "text-light-muted dark:text-dark-muted"
          }`}>
            <Clock className="w-3.5 h-3.5" />
            {otpSecsLeft > 0
              ? `Code expires in ${fmtSecs(otpSecsLeft)}`
              : "Code expired"}
          </div>
        )}

        {/* Error / lock alert */}
        {error && (
          <div className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            locked
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400"
              : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-400"
          }`}>
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 6-digit input boxes */}
        {!locked && (
          <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
            {digits.map((digit, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                disabled={isVerifying || otpSecsLeft === 0}
                className={`w-11 h-14 sm:w-12 sm:h-16 text-center text-xl font-bold rounded-2xl border-2 bg-light-bg dark:bg-dark-bg text-light-main dark:text-dark-main transition-all duration-150 focus:outline-none select-none
                  ${digit
                    ? "border-primary shadow-[0_0_0_3px_rgba(108,99,255,0.15)]"
                    : "border-light-border dark:border-dark-border focus:border-primary focus:shadow-[0_0_0_3px_rgba(108,99,255,0.15)]"}
                  ${otpSecsLeft === 0 ? "opacity-50 cursor-not-allowed" : ""}
                `}
              />
            ))}
          </div>
        )}

        {/* Attempts left hint */}
        {attemptsLeft !== null && attemptsLeft > 0 && !locked && (
          <p className="text-center text-[11px] text-light-muted dark:text-dark-muted">
            {attemptsLeft} attempt{attemptsLeft === 1 ? "" : "s"} remaining before lockout
          </p>
        )}

        {/* Verify button */}
        {!locked && (
          <button
            onClick={handleSubmit}
            disabled={!isReady || isVerifying}
            className={`w-full py-3.5 rounded-2xl text-sm font-bold transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 ${
              isReady && !isVerifying
                ? "bg-primary hover:bg-primary-hover text-white shadow-soft"
                : "bg-light-border dark:bg-dark-border text-light-muted dark:text-dark-muted cursor-not-allowed"
            }`}
          >
            {isVerifying
              ? <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <><ShieldCheck className="w-4 h-4" /> Verify &amp; Create Account</>
            }
          </button>
        )}

        {/* Locked — restart */}
        {locked && (
          <button
            onClick={onBack}
            className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-soft flex items-center justify-center gap-2 transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Start over
          </button>
        )}

        {/* Resend */}
        {!locked && (
          <div className="text-center">
            <p className="text-xs text-light-muted dark:text-dark-muted mb-1">Didn't receive it?</p>
            <button
              onClick={handleResend}
              disabled={isResending || resendCooldown > 0}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline transition-opacity"
            >
              {isResending
                ? <><span className="inline-block w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" /> Sending…</>
                : resendCooldown > 0
                ? <><Clock className="w-3 h-3" /> Resend in {resendCooldown}s</>
                : <><RefreshCw className="w-3 h-3" /> Resend code</>
              }
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default OTPVerification;
