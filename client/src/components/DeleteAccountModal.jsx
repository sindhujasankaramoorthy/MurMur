// client/src/components/DeleteAccountModal.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X, Trash2, AlertTriangle, ShieldAlert, RefreshCw,
  Clock, AlertCircle, Loader2
} from "lucide-react";
import api from "../api/client";

const RESEND_COOLDOWN = 60;
const STEPS = { CONFIRM: "confirm", SENDING: "sending", OTP: "otp", DELETING: "deleting" };

const DeleteAccountModal = ({ onClose, onDeleted }) => {
  const [step, setStep]           = useState(STEPS.CONFIRM);
  const [digits, setDigits]       = useState(Array(6).fill(""));
  const [error, setError]         = useState("");
  const [locked, setLocked]       = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(null);
  const [maskedEmail, setMaskedEmail]   = useState("");
  const [otpSecsLeft, setOtpSecsLeft]   = useState(300);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending]       = useState(false);

  const inputRefs = useRef([]);

  // ── Timers ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== STEPS.OTP || otpSecsLeft <= 0) return;
    const id = setInterval(() => setOtpSecsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [step, otpSecsLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  // Focus first input when OTP step mounts
  useEffect(() => {
    if (step === STEPS.OTP) setTimeout(() => inputRefs.current[0]?.focus(), 50);
  }, [step]);

  const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // ── Step 1: Request OTP ───────────────────────────────────────────────────────
  const handleRequestOTP = async () => {
    setStep(STEPS.SENDING);
    setError("");
    try {
      const data = await api.post("/deletion/request-otp", {});
      setMaskedEmail(data.maskedEmail || "");
      const secs = data.expiresAt
        ? Math.max(0, Math.round((new Date(data.expiresAt) - Date.now()) / 1000))
        : 300;
      setOtpSecsLeft(secs);
      setStep(STEPS.OTP);
    } catch (err) {
      setError(err.message || "Could not send verification code. Please try again.");
      setStep(STEPS.CONFIRM);
    }
  };

  // ── OTP input handlers ────────────────────────────────────────────────────────
  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next  = [...digits]; next[index] = digit; setDigits(next); setError("");
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits]; next[index] = ""; setDigits(next);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        const next = [...digits]; next[index - 1] = ""; setDigits(next);
      }
    } else if (e.key === "ArrowLeft" && index > 0)  inputRefs.current[index - 1]?.focus();
    else if   (e.key === "ArrowRight" && index < 5) inputRefs.current[index + 1]?.focus();
    else if   (e.key === "Enter")                   handleConfirm();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const next = Array(6).fill("");
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next); setError("");
    inputRefs.current[Math.min(text.length, 5)]?.focus();
  };

  // ── Step 2: Confirm deletion ──────────────────────────────────────────────────
  const handleConfirm = useCallback(async () => {
    if (step !== STEPS.OTP || locked) return;
    const otp = digits.join("");
    if (otp.length < 6) { setError("Please enter all 6 digits."); return; }
    if (otpSecsLeft <= 0) { setError("Code expired. Please request a new one."); return; }

    setStep(STEPS.DELETING);
    setError("");

    try {
      await api.delete("/deletion/confirm", { otp });
      onDeleted(); // parent handles logout + redirect
    } catch (err) {
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
      setStep(STEPS.OTP);

      if (err.locked || err.expired) {
        setLocked(true);
        setError(err.message);
      } else {
        setError(err.message || "Verification failed.");
        if (err.attemptsLeft !== null) setAttemptsLeft(err.attemptsLeft);
      }
    }
  }, [digits, step, locked, otpSecsLeft, onDeleted]);

  // ── Resend ────────────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (isResending || resendCooldown > 0 || locked) return;
    setIsResending(true); setError("");
    try {
      const data = await api.post("/deletion/request-otp", {});
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
      setResendCooldown(RESEND_COOLDOWN);
      setAttemptsLeft(null);
      if (data.expiresAt) {
        setOtpSecsLeft(Math.max(0, Math.round((new Date(data.expiresAt) - Date.now()) / 1000)));
      }
    } catch (err) {
      setError(err.message || "Could not resend. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => step !== STEPS.DELETING && onClose()}>
      <div
        className="w-full max-w-sm bg-light-surface dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-2xl border-t sm:border border-light-border dark:border-[#262626] shadow-soft-lg overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-light-border/60 dark:border-dark-border/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/40">
              <Trash2 className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-light-main dark:text-dark-main">Delete Account</h3>
              <p className="text-[11px] text-rose-500 font-semibold">This action is permanent</p>
            </div>
          </div>
          {step !== STEPS.DELETING && (
            <button onClick={onClose} className="p-2 rounded-xl text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">

          {/* ── CONFIRM step ── */}
          {step === STEPS.CONFIRM && (
            <>
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 space-y-2">
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  What will be permanently deleted:
                </div>
                <ul className="text-xs text-rose-500/90 dark:text-rose-400/80 space-y-1 ml-6 list-disc">
                  <li>Your profile and account information</li>
                  <li>All friend connections</li>
                  <li>Your notifications and call history</li>
                  <li>Your uploaded photos and voice messages</li>
                  <li>All active sessions</li>
                </ul>
              </div>

              {error && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={onClose} className="flex-1 py-3 rounded-2xl border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted dark:text-dark-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleRequestOTP}
                  className="flex-1 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4" /> Verify &amp; Delete
                </button>
              </div>
            </>
          )}

          {/* ── SENDING step ── */}
          {step === STEPS.SENDING && (
            <div className="flex flex-col items-center gap-4 py-6">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-semibold text-light-main dark:text-dark-main">Sending verification code…</p>
            </div>
          )}

          {/* ── OTP step ── */}
          {step === STEPS.OTP && (
            <>
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-light-main dark:text-dark-main">
                  Enter the 6-digit code sent to
                </p>
                <p className="text-xs font-bold text-primary">{maskedEmail}</p>
              </div>

              {/* Expiry timer */}
              {!locked && (
                <div className={`flex items-center justify-center gap-1.5 text-xs font-semibold ${
                  otpSecsLeft <= 60 && otpSecsLeft > 0 ? "text-amber-500" : otpSecsLeft === 0 ? "text-rose-500" : "text-light-muted dark:text-dark-muted"
                }`}>
                  <Clock className="w-3.5 h-3.5" />
                  {otpSecsLeft > 0 ? `Expires in ${fmtSecs(otpSecsLeft)}` : "Code expired"}
                </div>
              )}

              {error && (
                <div className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                  locked
                    ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400"
                    : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-400"
                }`}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}

              {/* OTP inputs */}
              {!locked && (
                <div className="flex justify-center gap-2" onPaste={handlePaste}>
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
                      disabled={otpSecsLeft === 0}
                      className={`w-10 h-13 sm:w-11 sm:h-14 text-center text-xl font-bold rounded-2xl border-2 bg-light-bg dark:bg-dark-bg text-light-main dark:text-dark-main transition-all focus:outline-none
                        ${digit ? "border-rose-500 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]" : "border-light-border dark:border-dark-border focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.15)]"}
                        ${otpSecsLeft === 0 ? "opacity-50 cursor-not-allowed" : ""}
                      `}
                    />
                  ))}
                </div>
              )}

              {attemptsLeft !== null && attemptsLeft > 0 && !locked && (
                <p className="text-center text-[11px] text-light-muted dark:text-dark-muted">
                  {attemptsLeft} attempt{attemptsLeft === 1 ? "" : "s"} remaining
                </p>
              )}

              {/* Confirm button */}
              {!locked && (
                <button
                  onClick={handleConfirm}
                  disabled={digits.join("").length < 6 || otpSecsLeft === 0}
                  className="w-full py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Confirm Permanent Deletion
                </button>
              )}

              {locked && (
                <button onClick={onClose} className="w-full py-3 rounded-2xl border border-light-border dark:border-dark-border text-sm font-semibold text-light-muted hover:bg-light-bg dark:hover:bg-dark-bg transition-colors">
                  Close
                </button>
              )}

              {/* Resend */}
              {!locked && (
                <div className="text-center">
                  <button
                    onClick={handleResend}
                    disabled={isResending || resendCooldown > 0}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isResending
                      ? <><span className="inline-block w-3 h-3 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" /> Sending…</>
                      : resendCooldown > 0
                      ? <><Clock className="w-3 h-3" /> Resend in {resendCooldown}s</>
                      : <><RefreshCw className="w-3 h-3" /> Resend code</>
                    }
                  </button>
                </div>
              )}
            </>
          )}

          {/* ── DELETING step ── */}
          {step === STEPS.DELETING && (
            <div className="flex flex-col items-center gap-4 py-6">
              <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
              <p className="text-sm font-semibold text-light-main dark:text-dark-main">Deleting your account…</p>
              <p className="text-xs text-light-muted dark:text-dark-muted text-center">Please do not close this window</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default DeleteAccountModal;
