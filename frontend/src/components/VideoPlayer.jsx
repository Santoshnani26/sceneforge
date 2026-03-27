// ============================================================
//  SceneForge — VideoPlayer Component
//  File: frontend/src/components/VideoPlayer.jsx
//  Purpose: Glass-style HTML5 video player with custom
//           controls: play/pause, seek, mute, fullscreen,
//           time display.
// ============================================================

import { useState, useEffect, useRef } from "react";

/** Format seconds → "m:ss" */
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

/**
 * Glass video player.
 * Props:
 *   src   {string}  - Video URL (mp4)
 *   title {string}  - Optional caption shown below player
 */
export default function VideoPlayer({ src, title }) {
  const videoRef = useRef(null);

  const [playing,     setPlaying]     = useState(false);
  const [progress,    setProgress]    = useState(0);    // 0–100
  const [currentTime, setCurrentTime] = useState(0);
  const [duration,    setDuration]    = useState(0);
  const [muted,       setMuted]       = useState(false);

  // ── Event listeners ───────────────────────────────────────

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onTimeUpdate = () => {
      setCurrentTime(v.currentTime);
      setProgress(v.duration ? (v.currentTime / v.duration) * 100 : 0);
    };
    const onLoaded = () => setDuration(v.duration);
    const onEnded  = () => setPlaying(false);

    v.addEventListener("timeupdate",     onTimeUpdate);
    v.addEventListener("loadedmetadata", onLoaded);
    v.addEventListener("ended",          onEnded);

    return () => {
      v.removeEventListener("timeupdate",     onTimeUpdate);
      v.removeEventListener("loadedmetadata", onLoaded);
      v.removeEventListener("ended",          onEnded);
    };
  }, [src]);

  // ── Controls ─────────────────────────────────────────────

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (playing) { v.pause(); } else { v.play(); }
    setPlaying(p => !p);
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !muted;
    setMuted(m => !m);
  }

  function handleSeek(e) {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * duration;
  }

  function openFullscreen() {
    videoRef.current?.requestFullscreen?.();
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <div>
      {/* Player wrapper */}
      <div className={`video-player-wrap ${playing ? "playing" : ""}`}>
        {/* The video element itself */}
        <video
          ref={videoRef}
          src={src}
          onClick={togglePlay}
          style={{ cursor: "pointer" }}
        />

        {/* Hover controls overlay */}
        <div className="video-overlay">
          <div className="video-ctrl-bar">

            {/* Seek bar */}
            <div className="video-progress" onClick={handleSeek} title="Seek">
              <div className="video-progress-fill" style={{ width: `${progress}%` }} />
            </div>

            {/* Button row */}
            <div className="video-btns">
              {/* Play / Pause */}
              <button className="video-icon-btn" onClick={togglePlay} title={playing ? "Pause" : "Play"}>
                {playing ? "⏸" : "▶"}
              </button>

              {/* Mute */}
              <button className="video-icon-btn" onClick={toggleMute} title={muted ? "Unmute" : "Mute"}>
                {muted ? "🔇" : "🔊"}
              </button>

              {/* Fullscreen */}
              <button className="video-icon-btn" onClick={openFullscreen} title="Fullscreen">
                ⛶
              </button>

              {/* Time display */}
              <span className="video-time">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
          </div>
        </div>

        {/* Big play button overlay when paused */}
        {!playing && (
          <div className="video-big-play">
            <div className="video-big-play-btn">▶</div>
          </div>
        )}
      </div>

      {/* Optional caption */}
      {title && (
        <p style={{ fontSize: 13, color: "var(--text2)", marginTop: 10, textAlign: "center" }}>
          {title}
        </p>
      )}
    </div>
  );
}
