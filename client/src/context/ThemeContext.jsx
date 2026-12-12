// client/src/context/ThemeContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";

export const PRESET_THEMES = [
  {
    id: "slate",
    name: "Slate Blue (Default)",
    primary: "#50638F",
    primaryHover: "#42537A",
    secondary: "#DCD5F7",
    bgLight: "#F1F0F6",
    surfaceLight: "#FFFFFF",
    badge: "Default"
  },
  {
    id: "violet",
    name: "Midnight Violet",
    primary: "#7657F6",
    primaryHover: "#6444E3",
    secondary: "#A78BFA",
    bgLight: "#F7F6FC",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "emerald",
    name: "Fresh Mint",
    primary: "#10B981",
    primaryHover: "#059669",
    secondary: "#A7F3D0",
    bgLight: "#F0FDF4",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "rose",
    name: "Soft Rose",
    primary: "#EC4899",
    primaryHover: "#DB2777",
    secondary: "#FBCFE8",
    bgLight: "#FDF2F8",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "ocean",
    name: "Sky Cyan",
    primary: "#0EA5E9",
    primaryHover: "#0284C7",
    secondary: "#BAE6FD",
    bgLight: "#F0F9FF",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "amber",
    name: "Warm Amber",
    primary: "#F59E0B",
    primaryHover: "#D97706",
    secondary: "#FDE68A",
    bgLight: "#FFFBEB",
    surfaceLight: "#FFFFFF"
  }
];

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // 1. Dark vs Light Mode (defaults to dark mode on MurMur Midnight Slate)
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-theme-mode");
      if (saved === "light" || saved === "dark") return saved;
      return "dark";
    } catch {
      return "dark";
    }
  });

  // 2. Color Theme (defaults to Slate Blue #50638F, Lavender #DCD5F7, Cloud #F1F0F6, White #FFFFFF)
  const [activeTheme, setActiveTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-active-theme");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primary) return parsed;
      }
      return PRESET_THEMES[0];
    } catch {
      return PRESET_THEMES[0];
    }
  });

  // Apply dark class, theme-color meta tag, and theme mode persistence
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#171923" : activeTheme.primary);
    }
    try {
      localStorage.setItem("murmur-theme-mode", theme);
    } catch (e) {
      console.warn("Could not save theme mode", e);
    }
  }, [theme, activeTheme.primary]);

  // Apply CSS custom variables whenever activeTheme changes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-primary", activeTheme.primary);
    root.style.setProperty("--color-primary-hover", activeTheme.primaryHover || activeTheme.primary);
    root.style.setProperty("--color-secondary", activeTheme.secondary);
    if (activeTheme.bgLight) {
      root.style.setProperty("--color-bg-light", activeTheme.bgLight);
    }
    if (activeTheme.surfaceLight) {
      root.style.setProperty("--color-surface-light", activeTheme.surfaceLight);
    }

    try {
      localStorage.setItem("murmur-active-theme", JSON.stringify(activeTheme));
    } catch (e) {
      console.warn("Could not save active theme", e);
    }
  }, [activeTheme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const selectPresetTheme = (themeId) => {
    const found = PRESET_THEMES.find((t) => t.id === themeId);
    if (found) {
      setActiveTheme(found);
    }
  };

  const setCustomTheme = ({ primary, secondary, bgLight }) => {
    const newTheme = {
      id: "custom",
      name: "Custom Theme",
      primary,
      primaryHover: primary,
      secondary: secondary || "#DCD5F7",
      bgLight: bgLight || "#F1F0F6",
      surfaceLight: "#FFFFFF"
    };
    setActiveTheme(newTheme);
  };

  const resetToDefaultTheme = () => {
    setActiveTheme(PRESET_THEMES[0]);
    setTheme("dark");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        isDark: theme === "dark",
        activeTheme,
        selectPresetTheme,
        setCustomTheme,
        resetToDefaultTheme,
        presetThemes: PRESET_THEMES
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
