// client/src/context/ThemeContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";

export const PRESET_THEMES = [
  {
    id: "insta",
    name: "Instagram Classic",
    primary: "#0095F6",
    primaryHover: "#1877F2",
    secondary: "#E1306C",
    bgLight: "#FAFAFA",
    surfaceLight: "#FFFFFF",
    badge: "Default"
  },
  {
    id: "violet",
    name: "Direct Violet",
    primary: "#833AB4",
    primaryHover: "#6D28D9",
    secondary: "#C13584",
    bgLight: "#FAF5FF",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "rose",
    name: "Insta Berry",
    primary: "#E1306C",
    primaryHover: "#C13584",
    secondary: "#FD1D1D",
    bgLight: "#FFF1F2",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "emerald",
    name: "Fresh Mint",
    primary: "#10B981",
    primaryHover: "#059669",
    secondary: "#34D399",
    bgLight: "#F0FDF4",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "amber",
    name: "Sunset Gold",
    primary: "#F56040",
    primaryHover: "#E1306C",
    secondary: "#FCAF45",
    bgLight: "#FFFBEB",
    surfaceLight: "#FFFFFF"
  },
  {
    id: "slate",
    name: "Slate Blue",
    primary: "#50638F",
    primaryHover: "#42537A",
    secondary: "#DCD5F7",
    bgLight: "#F1F0F6",
    surfaceLight: "#FFFFFF"
  }
];

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // 1. Dark vs Light Mode (defaults to dark Instagram mode)
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-theme-mode-v2");
      if (saved) return saved;
      return "dark";
    } catch {
      return "dark";
    }
  });

  // 2. Color Theme (defaults to Instagram Classic #0095F6)
  const [activeTheme, setActiveTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("murmur-active-theme-v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primary) return parsed;
      }
      return PRESET_THEMES[0];
    } catch {
      return PRESET_THEMES[0];
    }
  });

  // Apply dark class and theme mode persistence + meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#000000" : "#FFFFFF");
    }
    try {
      localStorage.setItem("murmur-theme-mode-v2", theme);
    } catch (e) {
      console.warn("Could not save theme mode", e);
    }
  }, [theme]);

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
      localStorage.setItem("murmur-active-theme-v2", JSON.stringify(activeTheme));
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
      secondary: secondary || "#E1306C",
      bgLight: bgLight || "#FAFAFA",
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
