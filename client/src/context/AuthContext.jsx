// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/client";
import { detachPushSubscription } from "../hooks/usePushNotifications";

export const AuthContext = createContext();

// ── Map the backend User document to the shape the frontend expects ────────────
const mapBackendUser = (user) => ({
  id: user._id,
  displayName: user.displayName,
  username: user.username,
  email: user.email,
  avatar: user.profilePicture || "",
  bio: user.bio || "",
  birthdate: user.birthdate || null,
  onboardingCompleted: user.onboardingCompleted || false,
  authMethod: user.authMethod || "email",
  status: user.isOnline ? "online" : "offline",
  statusMessage: user.isOnline ? "Active now" : "Offline",
  joinedDate: user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "Recently",
  stats: { friends: 0, conversations: 0, mediaShared: 0 }
});

// Decode JWT payload safely without external libs to check local expiry
const isTokenLocallyValid = (token) => {
  if (!token || typeof token !== "string") return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (!payload?.id) return false;
    if (payload.exp && payload.exp * 1000 <= Date.now()) return false;
    return true;
  } catch {
    return false;
  }
};

const readCachedAuth = () => {
  try {
    const token = localStorage.getItem("murmur-token");
    if (!isTokenLocallyValid(token)) return { token: null, user: null };
    const rawUser = localStorage.getItem("murmur-auth-user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token, user: user?.id ? user : null };
  } catch {
    return { token: null, user: null };
  }
};

// Persist auth data into localStorage so ChatContext and other parts can read it
const persistAuth = (mappedUser, token) => {
  if (token) localStorage.setItem("murmur-token", token);
  localStorage.setItem("murmur-auth-user", JSON.stringify(mappedUser));
  localStorage.setItem("murmur-auth-session", "true");
  localStorage.setItem("murmur-profile", JSON.stringify(mappedUser));
};

const clearAuth = () => {
  localStorage.removeItem("murmur-token");
  localStorage.removeItem("murmur-auth-user");
  localStorage.removeItem("murmur-auth-session");
  localStorage.removeItem("murmur-profile");
};

// Google OAuth lands on /login#google_token=...[&new=1] or #google_error=...
// Consumed once at load, before the provider reads the stored token.
const consumeOAuthRedirect = () => {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const token = hash.get("google_token");
  const error = hash.get("google_error");
  if (!token && !error) return null;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (token) {
    clearAuth();
    localStorage.setItem("murmur-token", token);
    localStorage.setItem("murmur-auth-session", "true");
  }
  return { error, isNew: hash.get("new") === "1" };
};
const oauthRedirect = consumeOAuthRedirect();

export const AuthProvider = ({ children }) => {
  const initialCache = !oauthRedirect ? readCachedAuth() : { token: localStorage.getItem("murmur-token"), user: null };

  const [authUser, setAuthUser] = useState(initialCache.user);
  const [oauthError, setOauthError] = useState(oauthRedirect?.error || null);
  const [postLoginPath, setPostLoginPath] = useState(
    oauthRedirect?.isNew ? "/setup-profile" : "/dashboard"
  );
  // Instant optimistic authentication if we have a valid token + cached user!
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(initialCache.token && initialCache.user)
  );

  // Only block behind a startup spinner when we have a token (e.g. fresh Google OAuth)
  // with no cached user profile yet.
  const [isAuthLoading, setIsAuthLoading] = useState(
    () => Boolean(initialCache.token && !initialCache.user)
  );

  // ── Background session verification + sliding token renewal ─────────────────
  const revalidateSession = useCallback(async () => {
    const token = localStorage.getItem("murmur-token");
    if (!token) {
      setIsAuthLoading(false);
      return;
    }

    if (!isTokenLocallyValid(token)) {
      clearAuth();
      setIsAuthenticated(false);
      setAuthUser(null);
      setIsAuthLoading(false);
      return;
    }

    try {
      const data = await api.get("/auth/me", { retries: 2, timeout: 45000 });
      const mapped = mapBackendUser(data.user);
      setAuthUser(mapped);
      setIsAuthenticated(true);
      // Persist user + any sliding-renewed JWT returned by the backend
      persistAuth(mapped, data.token || token);
    } catch (err) {
      // Only log out when server explicitly rejects the token (401/404).
      // Keep cached prolonged login alive during offline / Render cold starts / 5xx!
      if (err.status === 401 || err.status === 404) {
        clearAuth();
        setIsAuthenticated(false);
        setAuthUser(null);
      }
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    revalidateSession();

    // Refresh session silently when app comes back to foreground
    const onVisible = () => {
      if (document.visibilityState === "visible" && localStorage.getItem("murmur-token")) {
        revalidateSession();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [revalidateSession]);

  // ── login ─────────────────────────────────────────────────────────────────────
  const login = async ({ identifier, password, rememberMe = true }) => {
    try {
      const data = await api.post(
        "/auth/login",
        {
          identifier: identifier.trim(),
          password,
          rememberMe
        },
        { timeout: 55000, retries: 2 }
      );

      const mapped = mapBackendUser(data.user);
      persistAuth(mapped, data.token);

      if (rememberMe) {
        localStorage.setItem("murmur-remembered-identifier", identifier.trim());
      } else {
        localStorage.removeItem("murmur-remembered-identifier");
      }

      setPostLoginPath(mapped.onboardingCompleted ? "/dashboard" : "/onboarding");
      setAuthUser(mapped);
      setIsAuthenticated(true);

      return { success: true, user: mapped };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Login failed. Please check your credentials."
      };
    }
  };

  // ── initRegistration — step 1: validate + send OTP ───────────────────────────
  const initRegistration = async ({ fullName, username, email, password, termsAccepted }) => {
    if (!termsAccepted) {
      return { success: false, error: "You must accept the Terms and Conditions to register." };
    }

    const cleanUsername = username.startsWith("@") ? username.slice(1).trim() : username.trim();

    try {
      const data = await api.post("/auth/register/init", {
        displayName: fullName.trim(),
        username:    cleanUsername.toLowerCase(),
        email:       email.trim().toLowerCase(),
        password
      }, { timeout: 45000 });
      // Persist session token so OTP page survives a refresh
      sessionStorage.setItem("murmur-reg-session", data.sessionToken);
      sessionStorage.setItem("murmur-reg-email",   email.trim().toLowerCase());
      return {
        success:      true,
        sessionToken: data.sessionToken,
        maskedEmail:  data.maskedEmail,
        expiresAt:    data.expiresAt
      };
    } catch (err) {
      return { success: false, error: err.message || "Registration failed. Please try again." };
    }
  };

  // ── verifyOTP — step 2: check code, create account, log in ───────────────────
  const verifyOTP = async ({ sessionToken, otp }) => {
    try {
      const data = await api.post("/auth/register/verify-otp", { sessionToken, otp }, { timeout: 45000 });

      const mapped = mapBackendUser(data.user);
      persistAuth(mapped, data.token);
      sessionStorage.removeItem("murmur-reg-session");
      sessionStorage.removeItem("murmur-reg-email");

      setPostLoginPath("/setup-profile");
      setAuthUser(mapped);
      setIsAuthenticated(true);

      return { success: true, user: mapped };
    } catch (err) {
      return {
        success:      false,
        error:        err.message || "Verification failed.",
        expired:      err.expired,
        locked:       err.locked,
        attemptsLeft: err.attemptsLeft
      };
    }
  };

  // ── resendOTP — regenerate + resend OTP ───────────────────────────────────────
  const resendOTP = async ({ sessionToken }) => {
    try {
      const data = await api.post("/auth/register/resend-otp", { sessionToken });
      return { success: true, expiresAt: data.expiresAt };
    } catch (err) {
      return { success: false, error: err.message || "Resend failed. Please try again." };
    }
  };

  // ── register (kept for backwards compat — now redirects to initRegistration) ──
  const register = initRegistration;

  // ── updateProfile — update displayName, bio, birthdate, avatar ───────────────
  const updateProfile = async (formData) => {
    try {
      const token = localStorage.getItem("murmur-token");
      const response = await fetch(
        (import.meta.env.VITE_API_URL || "/api") + "/users/me",
        {
          method:  "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body:    formData   // FormData — browser sets Content-Type with boundary
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Update failed.");

      const mapped = mapBackendUser(data.user);
      setAuthUser(mapped);
      localStorage.setItem("murmur-auth-user", JSON.stringify(mapped));
      localStorage.setItem("murmur-profile",   JSON.stringify(mapped));
      return { success: true, user: mapped };
    } catch (err) {
      return { success: false, error: err.message || "Could not update profile." };
    }
  };

  // ── completeOnboarding ────────────────────────────────────────────────────────
  const completeOnboarding = async () => {
    try {
      await api.patch("/auth/onboarding/complete", {});
      setAuthUser((prev) => prev ? { ...prev, onboardingCompleted: true } : prev);
      const stored = localStorage.getItem("murmur-auth-user");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          localStorage.setItem("murmur-auth-user", JSON.stringify({ ...parsed, onboardingCompleted: true }));
        } catch { /* ignore */ }
      }
    } catch { /* non-fatal — user still proceeds to dashboard */ }
  };

  // ── logout ────────────────────────────────────────────────────────────────────
  const logout = () => {
    detachPushSubscription(localStorage.getItem("murmur-token"));
    clearAuth();
    setIsAuthenticated(false);
    setAuthUser(null);
    setPostLoginPath("/dashboard");
    setOauthError(null);
  };

  // ── forgotPassword (mock — full reset email flow in a later build) ────────────
  const forgotPassword = async (email) => {
    if (!email || !email.includes("@")) {
      return { success: false, error: "Please provide a valid email address." };
    }
    await new Promise((r) => setTimeout(r, 600));
    return {
      success: true,
      message: `If an account with ${email} exists, a reset link has been sent.`
    };
  };

  return (
    <AuthContext.Provider
      value={{
        authUser,
        isAuthenticated,
        isAuthLoading,
        login,
        register,
        initRegistration,
        verifyOTP,
        resendOTP,
        updateProfile,
        completeOnboarding,
        logout,
        forgotPassword,
        oauthError,
        postLoginPath
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
