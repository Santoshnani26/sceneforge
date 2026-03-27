// ============================================================
//  SceneForge — ExportTab
//  File: frontend/src/components/ExportTab.jsx
//  Purpose: Export panel — download script (.txt),
//           storyboard (.json), video (MP4), full project.
// ============================================================

/**
 * Props:
 *   script      {object}
 *   storyboard  {object}
 *   videoUrl    {string|null}
 *   meta        {object}  - { genre, tone, duration, topic }
 *   onVideo     {Function} - Navigate to video tab
 */
export default function ExportTab({ script, storyboard, videoUrl, meta, onVideo }) {
  const hasResults = !!(script && storyboard);

  // ── Download helpers ─────────────────────────────────────

  function downloadTxt() {
    if (!script) return;
    const sep = "═".repeat(60);
    let txt = `VIDEO SCRIPT: ${script.title}\n${sep}\n\n`;
    txt += `HOOK: ${script.hook}\n\nLOGLINE: ${script.logline}\n\n`;
    txt += `DURATION: ${script.estimatedDuration}\nAUDIENCE: ${script.targetAudience}\n\n${sep}\n\n`;
    script.scenes?.forEach(s => {
      txt += `SCENE ${s.sceneNumber}: ${s.title} [${s.duration}]\n${"-".repeat(40)}\n`;
      if (s.action)    txt += `ACTION: ${s.action}\n`;
      if (s.narration) txt += `NARRATION: ${s.narration}\n`;
      s.dialogue?.forEach(d => { txt += `${d.speaker}: "${d.line}"\n`; });
      txt += "\n";
    });
    txt += `CALL TO ACTION: ${script.callToAction}`;
    triggerDownload(new Blob([txt], { type: "text/plain" }), "script.txt");
  }

  function downloadJSON(data, filename) {
    triggerDownload(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), filename);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: filename }).click();
    URL.revokeObjectURL(url);
  }

  // ── Export items config ───────────────────────────────────

  const exportItems = [
    {
      icon:    "📝",
      title:   "Script (TXT)",
      desc:    "Full screenplay with dialogue, narrations, scene breakdown and CTA.",
      label:   "Download .txt",
      avail:   !!script,
      style:   "btn-glow",
      onClick: downloadTxt,
    },
    {
      icon:    "🎬",
      title:   "Storyboard (JSON)",
      desc:    "All scene data: camera angles, visual descriptions, overlays, sound design.",
      label:   "Download .json",
      avail:   !!storyboard,
      style:   "btn-glow",
      onClick: () => downloadJSON(storyboard, "storyboard.json"),
    },
    {
      icon:    "🎥",
      title:   "Rendered Video (MP4)",
      desc:    "720p MP4 with Ken Burns effects, captions, fade transitions.",
      label:   "Open / Download",
      avail:   !!videoUrl,
      style:   "btn-video",
      onClick: () => window.open(videoUrl, "_blank"),
    },
    {
      icon:    "📦",
      title:   "Full Project (JSON)",
      desc:    "Everything bundled — script, storyboard, and project metadata.",
      label:   "Download .json",
      avail:   hasResults,
      style:   "btn-glow",
      onClick: () => downloadJSON(
        { script, storyboard, meta: { ...meta, createdAt: new Date().toISOString() } },
        "project.json"
      ),
    },
  ];

  // ── Render ────────────────────────────────────────────────

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 8 }}>
        Export Your Project
      </h2>
      <p style={{ fontSize: 13, color: "var(--text2)", marginBottom: 28 }}>
        Download script, storyboard, and rendered video in multiple formats
      </p>

      {/* Export cards grid */}
      <div className="grid-2" style={{ gap: 16 }}>
        {exportItems.map(item => (
          <div key={item.title} className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <span style={{ fontSize: 28 }}>{item.icon}</span>
              <div>
                <p style={{ fontSize: 15, fontWeight: 700 }}>{item.title}</p>
                <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6, marginTop: 4 }}>{item.desc}</p>
              </div>
            </div>
            <button
              className={`btn ${item.avail ? item.style : "btn-ghost"}`}
              style={{ alignSelf: "flex-start" }}
              onClick={item.action || item.onClick}
              disabled={!item.avail}
            >
              {item.avail ? item.label : "Generate first"}
            </button>
          </div>
        ))}
      </div>

      {/* Coming soon section */}
      <div className="card" style={{ marginTop: 20 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: "var(--text2)", marginBottom: 14, textTransform: "uppercase", letterSpacing: "0.07em" }}>
          Coming Soon
        </p>
        <div className="grid-3">
          {["PDF Storyboard", "SRT Subtitles", "Voiceover (MP3)", "Premiere XML", "Final Cut Pro XML", "YouTube Upload"].map(f => (
            <div key={f} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--border2)" }} />
              <span style={{ fontSize: 13, color: "var(--text3)" }}>{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA to render if no video yet */}
      {!videoUrl && hasResults && (
        <div style={{ marginTop: 20, padding: "20px 24px", background: "rgba(255,65,108,0.06)", border: "1px solid rgba(255,65,108,0.18)", borderRadius: 16, display: "flex", gap: 16, alignItems: "center" }}>
          <span style={{ fontSize: 28 }}>🎬</span>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Ready to render your video?</p>
            <p style={{ fontSize: 13, color: "var(--text2)" }}>Your storyboard is ready. Render to unlock MP4 download.</p>
          </div>
          <button className="btn btn-video" onClick={onVideo}>🎥 Render Now</button>
        </div>
      )}
    </div>
  );
}
