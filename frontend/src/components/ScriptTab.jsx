// ============================================================
//  SceneForge — ScriptTab
//  File: frontend/src/components/ScriptTab.jsx
//  Purpose: Renders the full formatted script — hook, all
//           scenes with narration/dialogue, and the CTA.
//           Also provides a plain-text download button.
// ============================================================

/**
 * Props:
 *   script     {object}   - Generated script object
 *   genre      {string}
 *   tone       {string}
 *   lang       {string}
 *   onGenerate {Function} - Navigate to generate tab
 */
export default function ScriptTab({ script, genre, tone, lang, onGenerate }) {

  // ── Download as .txt ──────────────────────────────────────

  function downloadScript() {
    if (!script) return;

    const separator = "═".repeat(60);
    const subline   = "-".repeat(40);
    let txt = `VIDEO SCRIPT: ${script.title}\n${separator}\n\n`;
    txt += `HOOK: ${script.hook}\n\nLOGLINE: ${script.logline}\n\n`;
    txt += `DURATION: ${script.estimatedDuration}\nAUDIENCE: ${script.targetAudience}\n\n`;
    txt += `${separator}\n\n`;

    script.scenes?.forEach(scene => {
      txt += `SCENE ${scene.sceneNumber}: ${scene.title} [${scene.duration}]\n${subline}\n`;
      if (scene.action)    txt += `ACTION: ${scene.action}\n`;
      if (scene.narration) txt += `NARRATION: ${scene.narration}\n`;
      scene.dialogue?.forEach(d => {
        txt += `${d.speaker}: "${d.line}"\n`;
      });
      txt += "\n";
    });

    txt += `CALL TO ACTION: ${script.callToAction}`;

    const blob = new Blob([txt], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: "script.txt" }).click();
    URL.revokeObjectURL(url);
  }

  // ── Empty state ───────────────────────────────────────────

  if (!script) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text3)" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📝</div>
        <p style={{ fontSize: 16, marginBottom: 12 }}>No script yet</p>
        <button className="btn btn-primary" onClick={onGenerate}>Generate one ↗</button>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, fontFamily: "'DM Serif Display', serif", marginBottom: 4 }}>
            {script.title}
          </h2>
          <p style={{ fontSize: 13, color: "var(--text2)" }}>
            {genre} · {tone} · {lang}
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={downloadScript}>
          ⬇ Download .txt
        </button>
      </div>

      {/* Hook block */}
      <div className="script-hook">
        <p className="hook-label">🪝 Opening Hook</p>
        <p style={{ fontSize: 16, lineHeight: 1.7, fontStyle: "italic" }}>
          "{script.hook}"
        </p>
      </div>

      {/* Scene blocks */}
      {script.scenes?.map((scene, i) => (
        <div key={i} className="card" style={{ marginBottom: 14, animationDelay: `${i * 0.05}s` }}>

          {/* Scene header */}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="chip chip-active">SCENE {scene.sceneNumber}</span>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{scene.title}</span>
            </div>
            <span className="chip chip-ghost">{scene.duration}</span>
          </div>

          {/* Action line */}
          {scene.action && (
            <p className="narration-text">[{scene.action}]</p>
          )}

          {/* Narration block */}
          {scene.narration && (
            <div className="dialogue-block">
              <p className="speaker-tag">Narration</p>
              <p className="dialogue-text">{scene.narration}</p>
            </div>
          )}

          {/* Dialogue lines */}
          {scene.dialogue?.map((line, j) => (
            <div key={j} className="dialogue-block">
              <p className="speaker-tag">{line.speaker}</p>
              <p className="dialogue-text">"{line.line}"</p>
            </div>
          ))}
        </div>
      ))}

      {/* Call to action */}
      {script.callToAction && (
        <div style={{
          background: "rgba(52,211,153,0.07)",
          border: "1px solid rgba(52,211,153,0.20)",
          borderRadius: 14, padding: "16px 20px",
        }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "var(--green)", textTransform: "uppercase", letterSpacing: "0.10em", marginBottom: 6 }}>
            📣 Call to Action
          </p>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>{script.callToAction}</p>
        </div>
      )}
    </div>
  );
}
