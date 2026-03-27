// ============================================================
//  SceneForge — StoryboardTab
//  File: frontend/src/components/StoryboardTab.jsx
//  Purpose: Displays the full storyboard: timeline scrubber,
//           featured scene detail panel, and scene grid.
// ============================================================

import { useState } from "react";
import { SceneCard } from "./UI.jsx";

/**
 * Props:
 *   script      {object}   - Generated script
 *   storyboard  {object}   - Generated storyboard
 *   onGenerate  {Function} - Navigate back to generate tab
 *   onVideo     {Function} - Navigate to video tab
 *   onExport    {Function} - Navigate to export tab
 */
export default function StoryboardTab({ script, storyboard, onGenerate, onVideo, onExport }) {
  const [activeScene, setActiveScene] = useState(0);

  // ── Empty state ───────────────────────────────────────────

  if (!storyboard) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text3)" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🎬</div>
        <p style={{ fontSize: 16, marginBottom: 12 }}>No storyboard yet</p>
        <button className="btn btn-primary" onClick={onGenerate}>Generate one ↗</button>
      </div>
    );
  }

  const scenes     = storyboard.scenes || [];
  const current    = scenes[activeScene] || {};
  const unsplashKw = encodeURIComponent((current.visualKeywords || "cinematic").split(",")[0]);

  // ── Render ────────────────────────────────────────────────

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 4 }}>
            {script?.title || "Storyboard"}
          </h2>
          {script && (
            <p style={{ fontSize: 13, color: "var(--text2)" }}>
              {scenes.length} scenes · {script.estimatedDuration} · {script.targetAudience}
            </p>
          )}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-video btn-sm" onClick={onVideo}>🎥 Generate Video</button>
          <button className="btn btn-glow  btn-sm" onClick={onExport}>⬇ Export</button>
        </div>
      </div>

      {/* Timeline scrubber */}
      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
          Scene Timeline
        </p>
        <div className="timeline">
          {scenes.map((s, i) => (
            <div
              key={i}
              className={`timeline-item ${activeScene === i ? "active" : ""}`}
              onClick={() => setActiveScene(i)}
            >
              <p style={{ fontSize: 10, fontWeight: 700, color: activeScene === i ? "var(--accent)" : "var(--text3)", marginBottom: 3 }}>
                S{i + 1}
              </p>
              <p style={{ fontSize: 10, color: "var(--text2)", lineHeight: 1.3 }}>
                {(s.title || `Scene ${i + 1}`).slice(0, 16)}
              </p>
              <p style={{ fontSize: 10, color: "var(--accent2)", marginTop: 3 }}>{s.duration}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Featured scene detail card */}
      <div className="card card-glow" style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}>

          {/* Left: text details */}
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <span className="chip chip-active">SCENE {activeScene + 1}</span>
              <span className="chip chip-ghost">{current.duration}</span>
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>{current.title}</h3>
            <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.7, marginBottom: 14 }}>{current.visual}</p>

            {/* Metadata rows */}
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {[
                ["📷 Camera",    current.cameraAngle],
                ["🎞 Movement",  current.movement],
                ["💡 Lighting",  current.lighting],
                ["🎭 Mood",      current.mood],
                ["🎵 Sound",     current.soundDesign],
                ["🎨 Colour",    current.colorGrade],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label} style={{ display: "flex", gap: 8 }}>
                  <span style={{ fontSize: 12, color: "var(--text3)", minWidth: 90 }}>{label}</span>
                  <span style={{ fontSize: 12, color: "var(--text)" }}>{value}</span>
                </div>
              ))}
            </div>

            {/* Text overlay badge */}
            {current.textOverlay && (
              <div style={{ marginTop: 14, background: "rgba(108,138,255,0.08)", border: "1px solid rgba(108,138,255,0.2)", borderRadius: 10, padding: "10px 14px" }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
                  On-Screen Text
                </p>
                <p style={{ fontSize: 14, fontWeight: 600 }}>"{current.textOverlay}"</p>
              </div>
            )}
          </div>

          {/* Right: scene image */}
          <div style={{ borderRadius: 14, overflow: "hidden", aspectRatio: "16/9", background: "var(--surface2)" }}>
            <img
              src={`https://source.unsplash.com/720x405/?${unsplashKw}&sig=${activeScene + 100}`}
              alt={current.visual}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              onError={e => { e.target.style.display = "none"; }}
            />
          </div>

        </div>
      </div>

      {/* All scenes grid */}
      <div className="grid-3">
        {scenes.map((scene, i) => (
          <SceneCard
            key={i}
            scene={scene}
            idx={i}
            delay={i * 0.04}
            selected={activeScene === i}
            onClick={() => setActiveScene(i)}
          />
        ))}
      </div>
    </div>
  );
}
