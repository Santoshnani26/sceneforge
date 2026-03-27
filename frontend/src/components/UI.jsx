// ============================================================
//  SceneForge — Shared UI Components
//  File: frontend/src/components/UI.jsx
//  Purpose: Reusable presentational components used across
//           multiple tabs. No business logic here.
// ============================================================

import { useState } from "react";

// ── Navbar ────────────────────────────────────────────────────

/**
 * Sticky top navigation bar.
 * Props:
 *   tab        {string}   - Active tab key
 *   setTab     {Function} - Tab setter
 *   viralMode  {boolean}  - Viral mode on/off
 *   setViralMode {Function}
 *   hasVideo   {boolean}  - Show video-ready indicator dot
 */
export function Navbar({ tab, setTab, viralMode, setViralMode, hasVideo }) {
  const navItems = [
    { key: "generate",   label: "⚡ Studio" },
    { key: "storyboard", label: "🎬 Storyboard" },
    { key: "script",     label: "📝 Script" },
    { key: "video",      label: hasVideo ? "🎥 Video ●" : "🎥 Video" },
    { key: "export",     label: "⬇ Export" },
  ];

  return (
    <nav className="navbar">
      {/* Logo */}
      <div className="logo">
        <div className="logo-dot">✦</div>
        <span>SceneForge</span>
        <span className="badge">AI</span>
      </div>

      {/* Nav items */}
      <div style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
        {navItems.map(({ key, label }) => (
          <button
            key={key}
            className={`nav-pill ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
            style={key === "video" && hasVideo ? { color: "#ff6b9d", borderColor: "rgba(255,65,108,0.35)" } : {}}
          >
            {label}
          </button>
        ))}

        {/* Viral mode toggle */}
        <button
          className={`btn btn-sm ${viralMode ? "btn-gold" : "btn-ghost"}`}
          onClick={() => setViralMode(v => !v)}
          style={{ marginLeft: 4 }}
        >
          {viralMode ? "🔥 Viral ON" : "🔥 Viral"}
        </button>
      </div>
    </nav>
  );
}

// ── Stage Loader ─────────────────────────────────────────────

/**
 * Vertical list of pipeline stages with progress dots.
 * Props:
 *   stages  {string[]}  - Array of stage label strings
 *   current {number}    - Index of the currently active stage
 *   isVideo {boolean}   - Use red/orange video colour theme
 */
export function StageLoader({ stages, current, isVideo = false }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      {stages.map((label, i) => {
        const isDone   = i < current;
        const isActive = i === current;

        return (
          <div
            key={i}
            className={`loading-stage ${isActive ? (isVideo ? "video-active" : "active") : isDone ? "done" : ""}`}
            style={{ animationDelay: `${i * 0.04}s` }}
          >
            {/* Status dot */}
            <div className={`stage-dot ${isDone ? "done" : isActive ? (isVideo ? "video-active" : "active") : "pending"}`} />

            {/* Label */}
            <span style={{ fontSize: 13, fontWeight: 500, flex: 1, color: isActive ? "var(--text)" : "var(--text2)" }}>
              {label}
            </span>

            {/* Right-side indicator */}
            {isDone   && <span style={{ fontSize: 12, color: "var(--green)" }}>✓</span>}
            {isActive && <div className={`spinner ${isVideo ? "spinner-video" : ""}`} />}
          </div>
        );
      })}
    </div>
  );
}

// ── Waveform animation ────────────────────────────────────────

/**
 * Animated audio waveform bars — shown when video is rendering.
 * Props:
 *   active {boolean} - Animate when true, static bars when false
 */
export function Waveform({ active }) {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", height: 24 }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 3,
            minHeight: 4,
            borderRadius: 99,
            background: active ? "linear-gradient(#ff416c, #ffd200)" : "var(--border2)",
            animation: active ? `waveform ${0.6 + i * 0.08}s ease-in-out ${i * 0.07}s infinite alternate` : "none",
          }}
        />
      ))}
    </div>
  );
}

// ── Scene Card ────────────────────────────────────────────────

/**
 * Individual storyboard scene card with Unsplash image.
 * Props:
 *   scene    {object}   - Storyboard scene object
 *   idx      {number}   - 0-based index
 *   delay    {number}   - CSS animation delay in seconds
 *   selected {boolean}  - Highlighted border when true
 *   onClick  {Function}
 */
export function SceneCard({ scene, idx, delay = 0, selected = false, onClick }) {
  const keyword   = (scene.visualKeywords || scene.visual || "cinematic").split(",")[0].trim();
  const unsplashUrl = `https://source.unsplash.com/480x270/?${encodeURIComponent(keyword)}&sig=${idx}`;

  const [loaded, setLoaded] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      className={`scene-card ${selected ? "selected" : ""}`}
      style={{ animationDelay: `${delay}s` }}
      onClick={onClick}
    >
      {/* Image area */}
      <div className="scene-img-wrap">
        <span className="scene-num">SCENE {idx + 1}</span>
        <span className="scene-duration">{scene.duration || "4s"}</span>

        {!imgErr && (
          <img
            src={unsplashUrl}
            alt={scene.visual}
            onLoad={() => setLoaded(true)}
            onError={() => setImgErr(true)}
            style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.4s" }}
          />
        )}

        {/* Placeholder when image hasn't loaded */}
        {(!loaded || imgErr) && (
          <div className="img-placeholder" style={imgErr ? {} : { position: "absolute", inset: 0 }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
            <span style={{ fontSize: 11 }}>{scene.cameraAngle || "Wide Shot"}</span>
          </div>
        )}
      </div>

      {/* Text details */}
      <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.5 }}>
          {(scene.visual || scene.description || `Scene ${idx + 1}`).slice(0, 80)}
        </p>

        {/* Text overlay badge */}
        {scene.textOverlay && (
          <div style={{ background: "rgba(108,138,255,0.08)", border: "1px solid rgba(108,138,255,0.2)", borderRadius: 8, padding: "5px 9px" }}>
            <p style={{ fontSize: 11, color: "var(--accent)", fontStyle: "italic" }}>
              "{scene.textOverlay}"
            </p>
          </div>
        )}

        {/* Chips */}
        <div className="tag-wrap">
          {scene.cameraAngle && <span className="chip chip-ghost" style={{ fontSize: 10 }}>📷 {scene.cameraAngle}</span>}
          {scene.mood         && <span className="chip chip-ghost" style={{ fontSize: 10 }}>🎭 {scene.mood}</span>}
        </div>
      </div>
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────

/**
 * Small metric display card.
 * Props: value, label, color (CSS custom property string)
 */
export function StatCard({ value, label, color = "var(--accent)" }) {
  return (
    <div className="stat-card">
      <span className="stat-val" style={{ color, fontSize: typeof value === "string" && value.length > 6 ? 14 : 22 }}>
        {value || "—"}
      </span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

// ── Toggle switch ─────────────────────────────────────────────

/**
 * macOS-style toggle.
 * Props: on {boolean}, onToggle {Function}, label {string}
 */
export function Toggle({ on, onToggle, label, sublabel }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div>
        <p style={{ fontSize: 13, fontWeight: 600 }}>{label}</p>
        {sublabel && <p style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{sublabel}</p>}
      </div>
      <button
        className={`toggle ${on ? "on" : "off"}`}
        onClick={() => onToggle(!on)}
        aria-label={label}
      >
        <div className="toggle-knob" />
      </button>
    </div>
  );
}

// ── Divider ───────────────────────────────────────────────────

export function Divider() {
  return <hr className="divider" />;
}
