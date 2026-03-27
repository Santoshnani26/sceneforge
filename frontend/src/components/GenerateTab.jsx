// ============================================================
//  SceneForge — GenerateTab
//  File: frontend/src/components/GenerateTab.jsx
//  Purpose: The main "Studio" tab. Contains the form for
//           topic/genre/tone/duration, the generate button,
//           the live stage loader, and the sidebar stats/hook.
// ============================================================

import { StageLoader, StatCard } from "./UI.jsx";
import { GENRES, TONES, DURATIONS, LANGUAGES, VIDEO_FORMATS, TRENDING_TOPICS, FEATURE_TAGS } from "../utils/constants.js";

/**
 * Props (all passed down from App):
 *   form           {object}   - { topic, genre, tone, duration, lang, format }
 *   setForm        {Function} - Setter for any form field: setForm("topic", value)
 *   viralMode      {boolean}
 *   setViralMode   {Function}
 *   onGenerate     {Function} - Calls useScriptGenerator.generate()
 *   generator      {object}   - Full useScriptGenerator return value
 *   script         {object}   - Generated script (may be null)
 *   storyboard     {object}   - Generated storyboard (may be null)
 *   onViewStoryboard {Function}
 *   onViewVideo      {Function}
 */
export default function GenerateTab({
  form, setForm,
  viralMode, setViralMode,
  onGenerate,
  generator,
  script,
  storyboard,
  onViewStoryboard,
  onViewVideo,
}) {
  const { generating, stageIndex, progress, streamText, error, stages, suggestions } = generator;
  const hasResults = !!(script && storyboard);

  return (
    <div>
      {/* ── Hero ────────────────────────────────────────────── */}
      <div className="hero">
        <div className="hero-eyebrow">
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", display: "inline-block" }} />
          AI-Powered Video Production Suite
        </div>
        <h1 className="hero-title">Script. Storyboard.<br />Render.</h1>
        <p className="hero-sub">
          Turn any idea into a production-ready video — complete with Ken Burns scenes,
          captions, voiceover and MP4 export.
        </p>
        {/* Trending topic quick-fill chips */}
        <div className="trending-strip">
          <span style={{ fontSize: 12, color: "var(--text3)", fontWeight: 600 }}>🔥 Trending:</span>
          {TRENDING_TOPICS.map(t => (
            <button key={t} className="chip chip-ghost" onClick={() => setForm("topic", t)}>{t}</button>
          ))}
        </div>
      </div>

      {/* ── Two-column layout ───────────────────────────────── */}
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>

        {/* ── Left column: form + loader ── */}
        <div style={{ flex: "1 1 520px", display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Viral mode banner */}
          {viralMode && (
            <div className="viral-banner">
              <span style={{ fontSize: 24 }}>🔥</span>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: "var(--gold)" }}>Viral Mode Active</p>
                <p style={{ fontSize: 12, color: "var(--text2)" }}>Optimizing for maximum engagement & shareability</p>
              </div>
              {/* Format chips */}
              <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                {VIDEO_FORMATS.map(f => (
                  <button
                    key={f}
                    className={`chip ${form.format === f ? "chip-gold" : "chip-ghost"}`}
                    onClick={() => setForm("format", f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input form card */}
          <div className="card card-glow">
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.07em" }}>
              ✦ Video Brief
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Topic textarea */}
              <div className="field-wrap">
                <label className="field-label">Topic / Concept</label>
                <textarea
                  className="field"
                  placeholder="e.g. The untold story of how music heals trauma…"
                  value={form.topic}
                  onChange={e => setForm("topic", e.target.value)}
                  rows={3}
                />
              </div>

              {/* Genre + Tone */}
              <div className="grid-2">
                <div className="field-wrap">
                  <label className="field-label">Genre</label>
                  <div className="select-wrap">
                    <select className="field" value={form.genre} onChange={e => setForm("genre", e.target.value)}>
                      {GENRES.map(g => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-wrap">
                  <label className="field-label">Tone</label>
                  <div className="select-wrap">
                    <select className="field" value={form.tone} onChange={e => setForm("tone", e.target.value)}>
                      {TONES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Duration + Language */}
              <div className="grid-2">
                <div className="field-wrap">
                  <label className="field-label">Duration</label>
                  <div className="select-wrap">
                    <select className="field" value={form.duration} onChange={e => setForm("duration", e.target.value)}>
                      {DURATIONS.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-wrap">
                  <label className="field-label">Language</label>
                  <div className="select-wrap">
                    <select className="field" value={form.lang} onChange={e => setForm("lang", e.target.value)}>
                      {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Generate button */}
          <button
            className={`btn btn-lg ${viralMode ? "btn-gold" : "btn-primary"}`}
            style={{ width: "100%", justifyContent: "center" }}
            onClick={onGenerate}
            disabled={generating || !form.topic.trim()}
          >
            {generating
              ? <><div className="spinner" style={{ borderTopColor: "#fff" }} /> Generating…</>
              : viralMode
                ? <><span>🔥</span> Generate Viral Script</>
                : <><span>✦</span> Generate Script & Storyboard</>
            }
          </button>

          {/* Live stage loader (shown while generating) */}
          {generating && (
            <div className="card scale-in">
              {/* Progress bar */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    AI is writing…
                  </span>
                  <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 700 }}>{progress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Stage list */}
              <StageLoader stages={stages} current={stageIndex} />

              {/* Live stream preview */}
              {streamText && (
                <div style={{ marginTop: 12, maxHeight: 90, overflow: "hidden", position: "relative" }}>
                  <p style={{ fontSize: 11, color: "var(--text2)", fontFamily: "monospace", lineHeight: 1.6 }} className="stream-cursor">
                    {streamText.slice(-200)}
                  </p>
                  <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 36, background: "linear-gradient(transparent, var(--bg2))" }} />
                </div>
              )}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="error-box">
              <p style={{ fontSize: 13, color: "var(--red)" }}>⚠ {error}</p>
            </div>
          )}

          {/* AI Suggestions (post-generation) */}
          {suggestions.length > 0 && (
            <div className="card fade-in">
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--accent2)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
                ✦ AI Suggestions
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {suggestions.map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 10 }}>
                    <span style={{ color: "var(--accent)", fontSize: 13 }}>{i + 1}.</span>
                    <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6 }}>{s}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right column: stats + hook + nav buttons ── */}
        <div style={{ flex: "0 0 300px", display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Quick stats */}
          <div className="card">
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 14 }}>
              Stats
            </p>
            <div className="grid-2">
              <StatCard value={script?.scenes?.length} label="Scenes"   color="var(--accent)" />
              <StatCard value={script?.estimatedDuration || form.duration} label="Duration" color="var(--accent2)" />
              <StatCard value={form.genre}    label="Genre"    color="var(--accent3)" />
              <StatCard value={form.tone}     label="Tone"     color="var(--gold)" />
            </div>
          </div>

          {/* Hook preview */}
          {script && (
            <div className="card fade-in">
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--gold)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                🪝 Hook
              </p>
              <p style={{ fontSize: 14, lineHeight: 1.65, fontStyle: "italic" }}>"{script.hook}"</p>
              {script.logline && (
                <>
                  <hr className="divider" />
                  <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6 }}>{script.logline}</p>
                </>
              )}
            </div>
          )}

          {/* Navigation buttons */}
          {hasResults && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button className="btn btn-glow"  style={{ width: "100%", justifyContent: "center" }} onClick={onViewStoryboard}>🎬 View Storyboard</button>
              <button className="btn btn-video" style={{ width: "100%", justifyContent: "center" }} onClick={onViewVideo}>🎥 Generate Video</button>
            </div>
          )}

          {/* Feature tag list */}
          <div className="card">
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>
              What you get
            </p>
            <div className="tag-wrap">
              {FEATURE_TAGS.map(f => (
                <span key={f} className="chip chip-ghost" style={{ fontSize: 10 }}>{f}</span>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
