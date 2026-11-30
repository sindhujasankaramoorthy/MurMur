// client/src/pages/GoogleCallback.jsx
// Handles the redirect from Google OAuth: reads ?token= or ?error= from URL.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import api from "../api/client";

const ERROR_MESSAGES = {
  email_exists:
    "An account with this email already exists. Please sign in with your email and password instead.",
  google_failed:
    "Google sign-in was cancelled or failed. Please try again.",
  server_error:
    "Something went wrong on our end. Please try again in a moment.",
};

const GoogleCallback = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const params  = new URLSearchParams(window.location.search);
    const token   = params.get("token");
    const errCode = params.get("error");
    const isNew   = params.get("new") === "1";

    if (errCode) {
      setError(ERROR_MESSAGES[errCode] || ERROR_MESSAGES.google_failed);
      return;
    }

    if (!token) {
      setError(ERROR_MESSAGES.google_failed);
      return;
    }

    // Store the JWT exactly the same way the email login does
    localStorage.setItem("murmur-token", token);

    // Fetch the full user profile to hydrate localStorage (same as /auth/me)
    api.get("/auth/me")
      .then(({ user }) => {
        const mapped = {
          id:                  user._id,
          displayName:         user.displayName,
          username:            user.username,
          email:               user.email,
          avatar:              user.profilePicture || "",
          bio:                 user.bio || "",
          birthdate:           user.birthdate || null,
          onboardingCompleted: user.onboardingCompleted || false,
          authMethod:          user.authMethod || "google",
          status:              "online",
          statusMessage:       "Active now",
          joinedDate:          user.createdAt
            ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
            : "Recently",
          stats: { friends: 0, conversations: 0, mediaShared: 0 }
        };
        localStorage.setItem("murmur-auth-user",    JSON.stringify(mapped));
        localStorage.setItem("murmur-auth-session", "true");
        localStorage.setItem("murmur-profile",      JSON.stringify(mapped));

        // New → profile setup → onboarding; returning with onboarding done → dashboard; else onboarding
        if (isNew) navigate("/setup-profile", { replace: true });
        else if (!mapped.onboardingCompleted) navigate("/onboarding", { replace: true });
        else navigate("/dashboard", { replace: true });
      })
      .catch(() => {
        localStorage.removeItem("murmur-token");
        setError("Could not load your profile. Please try signing in again.");
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-bg dark:bg-dark-bg p-4">
        <div className="w-full max-w-sm bg-light-surface dark:bg-dark-surface rounded-3xl p-8 border border-light-border dark:border-dark-border shadow-soft-lg text-center space-y-4">
          <div className="p-3 rounded-full bg-rose-100 dark:bg-rose-950/30 w-fit mx-auto">
            <AlertCircle className="w-7 h-7 text-rose-500" />
          </div>
          <h2 className="text-lg font-bold text-light-main dark:text-dark-main">Sign-in Failed</h2>
          <p className="text-sm text-light-muted dark:text-dark-muted">{error}</p>
          <button
            onClick={() => navigate("/login", { replace: true })}
            className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-bg dark:bg-dark-bg">
      <div className="flex flex-col items-center gap-4">
        <span className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold text-light-muted dark:text-dark-muted">Signing you in…</p>
      </div>
    </div>
  );
};

export default GoogleCallback;
