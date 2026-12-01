// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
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

// Persist auth data into localStorage so ChatContext and other parts can read it
const persistAuth = (mappedUser, token) => {
  localStorage.setItem("murmur-token", token);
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
  const [authUser, setAuthUser] = useState(null);
  const [oauthError, setOauthError] = useState(oauthRedirect?.error || null);
  const [postLoginPath, setPostLoginPath] = useState(
    oauthRedirect?.isNew ? "/setup-profile" : "/dashboard"
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // isAuthLoading stays true while we verify an existing token on startup.
  // Components should show a spinner rather than redirect during this window.
  const [isAuthLoading, setIsAuthLoading] = useState(
    () => !!localStorage.getItem("murmur-token")
  );

  // ── On mount: validate any stored token ──────────────────────────────────────
  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("murmur-token");
      if (!token) {
        setIsAuthLoading(false);
        return;
      }

      try {
        const data = await api.get("/auth/me");
        const mapped = mapBackendUser(data.user);
        setAuthUser(mapped);
        setIsAuthenticated(true);
        // Refresh stored user in case profile changed
        localStorage.setItem("murmur-auth-user", JSON.stringify(mapped));
        localStorage.setItem("murmur-profile", JSON.stringify(mapped));
      } catch {
        // Token expired, revoked, or server unreachable — clear local session
        clearAuth();
        setIsAuthenticated(false);
        setAuthUser(null);
      } finally {
        setIsAuthLoading(false);
      }
    };

    verifyToken();
  }, []);

  // ── login ─────────────────────────────────────────────────────────────────────
  const login = async ({ identifier, password, rememberMe = true }) => {
    try {
      const data = await api.post("/auth/login", {
        identifier: identifier.trim(),
        password
      });

      const mapped = mapBackendUser(data.user);
      persistAuth(mapped, data.token);

      if (rememberMe) {
        localStorage.setItem("murmur-remembered-identifier", identifier.trim());
      } else {
        localStorage.removeItem("murmur-remembered-identifier");
      }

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
      });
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
      const data = await api.post("/auth/register/verify-otp", { sessionToken, otp });

      const mapped = mapBackendUser(data.user);
      persistAuth(mapped, data.token);
      sessionStorage.removeItem("murmur-reg-session");
      sessionStorage.removeItem("murmur-reg-email");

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
    // ChatProvider unmounts with the Dashboard on redirect — no extra cleanup needed
  };

  // ── forgotPassword (mock — full reset email flow in a later build) ────────────
  const forgotPassword = async (email) => {
    if (!email || !email.includes("@")) {
      return { success: false, error: "Please provide a valid email address." };
    }
    // Simulated delay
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
