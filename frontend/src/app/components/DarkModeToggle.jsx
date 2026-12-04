"use client";
import { useState, useEffect } from "react";
import { PiSunDimLight, PiMoon } from "react-icons/pi";

const THEME_COLOR = { dark: "#161c23", light: "#f3f5f7" };

export default function DarkModeToggle() {
  const [darkMode, setDarkMode] = useState(null); // unknown until mounted: the server can't read localStorage

  useEffect(() => {
    setDarkMode(JSON.parse(localStorage.getItem("darkMode")) ?? true);
  }, []);

  useEffect(() => {
    if (darkMode === null) return;
    const theme = darkMode ? "dark" : "light";
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
    // keep the phone status bar matching the page
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  }, [darkMode]);

  // Same-size button before mount, so the navbar doesn't shift when the icon appears
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setDarkMode((prev) => !prev)}
      disabled={darkMode === null}
      aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
      title={darkMode ? "Light theme" : "Dark theme"}
    >
      {darkMode === null ? null : darkMode ? <PiSunDimLight size={20} /> : <PiMoon size={20} />}
    </button>
  );
}
