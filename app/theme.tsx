"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoon, faSun } from "@fortawesome/free-solid-svg-icons";
export function Theme() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("sunset-theme", next);
    } catch {
      /* Private browsing may disable storage. */
    }
  }
  return (
    <button
      type="button"
      className="theme"
      aria-label="Toggle light and dark mode"
      title="Toggle light and dark mode"
      onClick={toggle}
    >
      <FontAwesomeIcon className="moon" icon={faMoon} />
      <FontAwesomeIcon className="sun" icon={faSun} />
    </button>
  );
}
