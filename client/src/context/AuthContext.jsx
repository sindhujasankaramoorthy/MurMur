// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../api/client";

export const AuthContext = createContext();

// ── Map the backend User document to the shape the frontend expects ────────────
const mapBackendUser = (user) => ({
  id: user._id,
  displayName: user.displayName,
  username: user.username,
  email: user.email,
  // fall back to a placeholder avatar until profile-picture upload is added
  avatar: user.profilePicture ||
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=240&auto=format&fit=crop&q=80",
  bio: user.bio || "",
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

export const AuthProvider = ({ children }) => {
  const [authUser, setAuthUser] = useState(null);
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

  // ── register ──────────────────────────────────────────────────────────────────
  const register = async ({ fullName, username, email, password, termsAccepted }) => {
    if (!termsAccepted) {
      return { success: false, error: "You must accept the Terms and Conditions to register." };
    }

    const cleanUsername = username.startsWith("@")
      ? username.slice(1).trim()
      : username.trim();

    try {
      const data = await api.post("/auth/register", {
        displayName: fullName.trim(),
        username: cleanUsername.toLowerCase(),
        email: email.trim().toLowerCase(),
        password
      });

      const mapped = mapBackendUser(data.user);
      persistAuth(mapped, data.token);

      setAuthUser(mapped);
      setIsAuthenticated(true);

      return { success: true, user: mapped };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Registration failed. Please try again."
      };
    }
  };

  // ── logout ────────────────────────────────────────────────────────────────────
  const logout = () => {
    clearAuth();
    setIsAuthenticated(false);
    setAuthUser(null);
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
        logout,
        forgotPassword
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
