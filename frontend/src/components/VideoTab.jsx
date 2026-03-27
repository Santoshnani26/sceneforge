// ============================================================
//  SceneForge — VideoTab
//  File: frontend/src/components/VideoTab.jsx
//  Purpose: Video generation UI — settings panel, render
//           button, animated progress card, glass player.
// ============================================================

import { StageLoader, Toggle, Waveform } from "./UI.jsx";
import VideoPlayer from "./VideoPlayer.jsx";
import { PYTHON_API } from "../utils/api.js";

/**
 * Props:
 *   script      {object}   - Generated script
 *   storyboard  {object}   - Generated storyboard
 *   renderer    {object}   - Full useVideoRenderer return value
 *   onGenerate  {Function} - Navigate to generate tab
 */
export default function VideoTab({ script, storyboard, renderer, onGenerate }) {
  const {
    useTTS, setUseTTS, elevenKey, setElevenKey,
    rendering, jobId, jobStatus, progress, message, stageIndex, videoUrl, error,
    stages,
    startRender, resetVideo,
  } = renderer;

  const hasContent = !!(script && storyboard);
  const scenes     = storyboard?.scenes || [];

  // ── Empty state ───────────────────────────────────────────

  if (!hasContent) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0" }}>
        <div style={{ fontSize: 56, marginBottom: 16, animation: "float 3s ease infinite" }}>🎬</div>
        <p style={{ fontSize: 16, marginBottom: 8 }}>Generate a script & storyboard first</p>
        <p style={{ fontSize: 13, color: "var(--text3)", marginBottom: 24 }}>
          The video engine needs your storyboard scenes to create clips
        </p>
        <button className="btn btn-primary" onClick={onGenerate}>Go to Studio ↗</button>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 4,
            background: "linear-gradient(135deg,#ff6b9d,#ffd200)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
            Video Generator
          </h2>
          <p style={{ fontSize: 13, color: "var(--text2)" }}>
            Convert your storyboard into a rendered MP4 with Ken Burns effects & captions
          </p>
        </div>
        {videoUrl && (
          <a className="btn btn-ghost btn-sm" href={videoUrl} download="sceneforge-video.mp4">
            ⬇ Download MP4
          </a>
        )}
      </div>

      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>

        {/* ── Left: settings panel ── */}
        <div style={{ flex: "0 0 320px", display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Render settings */}
          <div className="card">
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 16 }}>
              ⚙ Render Settings
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Static toggles (always on) */}
              <Toggle on={true} onToggle={() => {}} label="Ken Burns Effect"  sublabel="Slow zoom on each scene" />
              <hr className="divider" style={{ margin: "2px 0" }} />
              <Toggle on={true} onToggle={() => {}} label="Fade Transitions"  sublabel="0.5s fade between scenes" />
              <hr className="divider" style={{ margin: "2px 0" }} />
              <Toggle on={true} onToggle={() => {}} label="Text Captions"     sublabel="Burn subtitles on video" />
              <hr className="divider" style={{ margin: "2px 0" }} />

              {/* Voiceover toggle (interactive) */}
              <Toggle
                on={useTTS}
                onToggle={setUseTTS}
                label="Voiceover (TTS)"
                sublabel="Google TTS or ElevenLabs"
              />

              {/* ElevenLabs key (shown when TTS enabled) */}
              {useTTS && (
                <div className="field-wrap fade-in">
                  <label className="field-label">ElevenLabs API Key (optional)</label>
                  <input
                    className="field"
                    placeholder="sk-... (leave blank for Google TTS)"
                    value={elevenKey}
                    onChange={e => setElevenKey(e.target.value)}
                    type="password"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Render summary */}
          <div className="card">
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 12 }}>
              📊 Render Summary
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                ["Scenes",      scenes.length],
                ["Resolution",  "1280 × 720 (720p)"],
                ["Frame Rate",  "24 fps"],
                ["Codec",       "H.264 / AAC"],
                ["Format",      "MP4"],
                ["Est. Time",   `~${Math.ceil(scenes.length * 4)}s`],
              ].map(([label, value]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "var(--text3)" }}>{label}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Render / Re-render / Download buttons */}
          {!rendering && !videoUrl && (
            <button className="btn btn-video btn-lg" style={{ width: "100%", justifyContent: "center" }} onClick={() => startRender(storyboard, script)}>
              <span>🎬</span> Render Video
            </button>
          )}

          {!rendering && videoUrl && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button className="btn btn-video"  style={{ width: "100%", justifyContent: "center" }} onClick={() => { resetVideo(); startRender(storyboard, script); }}>
                🔄 Re-Render
              </button>
              <a className="btn btn-ghost" style={{ width: "100%", justifyContent: "center" }} href={videoUrl} download="sceneforge-video.mp4">
                ⬇ Download MP4
              </a>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="error-box">
              <p style={{ fontSize: 13, color: "var(--red)", fontWeight: 600, marginBottom: 4 }}>⚠ Render Failed</p>
              <p style={{ fontSize: 12, color: "var(--text2)" }}>{error}</p>
              <p style={{ fontSize: 11, color: "var(--text3)", marginTop: 8 }}>
                Make sure the Python backend is running:<br />
                <code style={{ color: "var(--accent3)" }}>uvicorn server:app --port 8000</code>
              </p>
            </div>
          )}
        </div>

        {/* ── Right: progress + player ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Queued state */}
          {rendering && jobStatus === "queued" && (
            <div className="render-card">
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div className="spinner spinner-video spinner-lg" />
                <div>
                  <p className="render-title">Queued for rendering…</p>
                  <p style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>Job ID: {jobId}</p>
                </div>
              </div>
            </div>
          )}

          {/* Active rendering progress */}
          {rendering && jobStatus === "running" && (
            <div className="render-card">
              {/* Title row */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className="spinner spinner-video spinner-lg" />
                  <div>
                    <p className="render-title">Rendering Video…</p>
                    <p style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>{message}</p>
                  </div>
                </div>
                <Waveform active={true} />
              </div>

              {/* Progress bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em" }}>Progress</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#ff6b9d" }}>{progress}%</span>
                </div>
                <div className="progress-bar video">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* Stage list */}
              <StageLoader stages={stages} current={stageIndex} isVideo={true} />

              {/* Info hint */}
              <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(255,65,108,0.05)", borderRadius: 10, border: "1px solid rgba(255,65,108,0.15)" }}>
                <p style={{ fontSize: 11, color: "rgba(255,150,150,0.7)" }}>
                  💡 Processing {scenes.length} scenes. Estimated time: {Math.ceil(scenes.length * 3 + 10)}–{Math.ceil(scenes.length * 5 + 20)}s
                </p>
              </div>
            </div>
          )}

          {/* Video ready — player */}
          {videoUrl && (
            <div className="scale-in">
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }}>
                <span style={{ fontSize: 20 }}>🎉</span>
                <div>
                  <p style={{ fontSize: 15, fontWeight: 700, background: "linear-gradient(135deg,#ff6b9d,#ffd200)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                    Your video is ready!
                  </p>
                  <p style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>
                    {scenes.length} scenes · 720p · MP4
                  </p>
                </div>
              </div>
              <VideoPlayer src={videoUrl} title={script?.title} />
            </div>
          )}

          {/* Scene preview grid (idle state, before rendering) */}
          {!rendering && !videoUrl && (
            <div className="card">
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 14 }}>
                Scenes to render
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
                {scenes.slice(0, 8).map((s, i) => {
                  const kw = encodeURIComponent((s.visualKeywords || "cinematic").split(",")[0]);
                  return (
                    <div key={i} style={{ borderRadius: 10, overflow: "hidden", aspectRatio: "16/9", background: "var(--surface2)", position: "relative" }}>
                      <img
                        src={`https://source.unsplash.com/320x180/?${kw}&sig=${i * 5}`}
                        alt=""
                        style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.7 }}
                        onError={e => { e.target.style.display = "none"; }}
                      />
                      <div style={{ position: "absolute", bottom: 4, left: 4, background: "rgba(0,0,0,0.6)", borderRadius: 5, padding: "2px 6px", fontSize: 10, fontWeight: 700, color: "#fff" }}>
                        S{i + 1}
                      </div>
                    </div>
                  );
                })}
              </div>
              {scenes.length > 8 && (
                <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 10 }}>
                  +{scenes.length - 8} more scenes…
                </p>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
