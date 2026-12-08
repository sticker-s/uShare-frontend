import { useState, useEffect, useRef } from "react";

const THEMES = [
  { id: "light", label: "Light", bg: "#f4f6fb", accent: "#2563eb" },
  { id: "dark", label: "Dark", bg: "#0e1116", accent: "#34d399" },
  { id: "sepia", label: "Sepia", bg: "#f4f0e8", accent: "#3d352e" },
  { id: "midnight", label: "Midnight", bg: "#070c18", accent: "#38bdf8" },
  { id: "soft-purple", label: "Soft Purple", bg: "#f4f0fc", accent: "#7c5dfa" },
];

export default function ThemeDropdown({ theme, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const current = THEMES.find((t) => t.id === theme) || THEMES[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="theme-dropdown" ref={containerRef}>
      <button
        type="button"
        className="theme-dropdown-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select theme"
      >
        <span
          className="theme-swatch"
          style={{
            background: `linear-gradient(135deg, ${current.bg} 50%, ${current.accent} 50%)`,
          }}
        />
        <span className="theme-dropdown-label">{current.label}</span>
        <svg
          className={`theme-chevron ${open ? "open" : ""}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <ul className="theme-dropdown-menu" role="listbox" aria-label="Theme options">
          {THEMES.map((t) => {
            const isSelected = t.id === current.id;
            return (
              <li key={t.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`theme-option ${isSelected ? "active" : ""}`}
                  onClick={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                >
                  <span
                    className="theme-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)`,
                    }}
                  />
                  <span className="theme-option-label">{t.label}</span>
                  {isSelected && <span className="theme-check">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
