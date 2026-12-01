// server/config/passport.js
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import crypto from "crypto";
import User from "../models/User.js";

export const initPassport = () => {
  passport.use(
    new GoogleStrategy(
      {
        clientID:     process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL:  process.env.GOOGLE_CALLBACK_URL ||
                      "http://localhost:5000/api/auth/google/callback",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const googleId = profile.id;
          const email    = profile.emails?.[0]?.value?.toLowerCase() || null;
          const emailVerified = profile.emails?.[0]?.verified ?? profile._json?.email_verified ?? false;
          const avatar   = profile.photos?.[0]?.value || "";
          const name     = profile.displayName ||
                           [profile.name?.givenName, profile.name?.familyName]
                             .filter(Boolean).join(" ") ||
                           "MurMur User";

          // ── 1. Existing Google-linked account ─────────────────────────────────
          let user = await User.findOne({ googleId });
          if (user) return done(null, { user, isNew: false });

          // ── 2. Email matches an existing email/password account ───────────────
          if (email) {
            const byEmail = await User.findOne({ email });
            if (byEmail) {
              // Only link when Google vouches for the address, otherwise anyone could claim it
              if (!emailVerified) return done(null, false, { message: "email_exists" });
              byEmail.googleId = googleId;
              if (!byEmail.profilePicture && avatar) byEmail.profilePicture = avatar;
              await byEmail.save({ validateBeforeSave: false });
              return done(null, { user: byEmail, isNew: false });
            }
          }

          // ── 3. New user — create account ──────────────────────────────────────
          // Derive a unique username from display name
          let base = name.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").slice(0, 24);
          if (!base || base === "_") base = "user";
          let username = base;
          let suffix   = 1;
          while (await User.exists({ username })) {
            username = `${base}${suffix++}`;
          }

          user = await User.create({
            displayName:    name,
            username,
            email,
            googleId,
            authMethod:     "google",
            profilePicture: avatar,
            // Random hex — never usable for login; satisfies minlength: 6
            password:       crypto.randomBytes(20).toString("hex"),
          });

          return done(null, { user, isNew: true });
        } catch (err) {
          return done(err);
        }
      }
    )
  );
};
