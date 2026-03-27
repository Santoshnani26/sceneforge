// ============================================================
//  SceneForge — useVideoRenderer Hook
//  File: frontend/src/hooks/useVideoRenderer.js
//  Purpose: All logic for submitting a render job to the
//           Python backend, polling progress, and returning
//           the final video URL when done.
// ============================================================

import { useState, useRef, useEffect } from "react";
import { callVideoAPI, pollJob, PYTHON_API } from "../utils/api.js";
import { VIDEO_RENDER_STAGES } from "../utils/constants.js";

export function useVideoRenderer() {
  // Settings (user-configurable)
  const [useTTS,     setUseTTS]     = useState(false);
  const [elevenKey,  setElevenKey]  = useState("");

  // Job / progress state
  const [rendering,   setRendering]   = useState(false);
  const [jobId,       setJobId]       = useState(null);
  const [jobStatus,   setJobStatus]   = useState(null);   // "queued"|"running"|"done"|"error"
  const [progress,    setProgress]    = useState(0);
  const [message,     setMessage]     = useState("");
  const [stageIndex,  setStageIndex]  = useState(-1);
  const [videoUrl,    setVideoUrl]    = useState(null);
  const [error,       setError]       = useState("");

  const pollTimer = useRef(null);

  // Clean up polling on unmount
  useEffect(() => () => clearInterval(pollTimer.current), []);

  // ── Build Unsplash image URLs for each scene ─────────────

  function buildImageUrls(scenes) {
    return scenes.map((scene, index) => {
      const keyword = (scene.visualKeywords || scene.visual || "cinematic")
        .split(",")[0]
        .trim();
      return `https://source.unsplash.com/1280x720/?${encodeURIComponent(keyword)}&sig=${index * 9 + 3}`;
    });
  }

  // ── Start render job ─────────────────────────────────────

  async function startRender(storyboard, script) {
    if (!storyboard || !script) return;

    setRendering(true);
    setError("");
    setVideoUrl(null);
    setJobId(null);
    setJobStatus("queued");
    setProgress(0);
    setMessage("Submitting job…");
    setStageIndex(0);

    const imageUrls = buildImageUrls(storyboard.scenes || []);

    try {
      // POST to Python backend — returns job_id immediately
      const response = await callVideoAPI("/api/generate-video", {
        storyboard:     storyboard,
        script:         script,
        image_urls:     imageUrls,
        use_tts:        useTTS,
        tts_lang:       "en",
        elevenlabs_key: elevenKey || undefined,
      });

      const id = response.job_id;
      setJobId(id);

      // ── Poll until done or error ───────────────────────
      pollTimer.current = setInterval(async () => {
        try {
          const job = await pollJob(id);

          // Map progress to a stage index
          const stageI = VIDEO_RENDER_STAGES.findIndex(s => s === job.message);
          setStageIndex(stageI >= 0 ? stageI : Math.floor((job.progress || 0) / 14));
          setProgress(job.progress || 0);
          setMessage(job.message || "");
          setJobStatus(job.status);

          if (job.status === "done") {
            clearInterval(pollTimer.current);
            setVideoUrl(PYTHON_API + job.result.video_url);
            setRendering(false);
          } else if (job.status === "error") {
            clearInterval(pollTimer.current);
            setError(job.message || "Render failed on the server.");
            setRendering(false);
          }
        } catch (pollErr) {
          clearInterval(pollTimer.current);
          setError(pollErr.message);
          setRendering(false);
        }
      }, 1800); // poll every 1.8 seconds

    } catch (submitErr) {
      setError(submitErr.message || "Could not connect to the video engine. Is the Python backend running?");
      setRendering(false);
    }
  }

  // ── Reset ────────────────────────────────────────────────

  function resetVideo() {
    clearInterval(pollTimer.current);
    setRendering(false);
    setJobId(null);
    setJobStatus(null);
    setProgress(0);
    setMessage("");
    setStageIndex(-1);
    setVideoUrl(null);
    setError("");
  }

  return {
    // Settings
    useTTS,      setUseTTS,
    elevenKey,   setElevenKey,

    // State
    rendering,
    jobId,
    jobStatus,
    progress,
    message,
    stageIndex,
    videoUrl,
    error,
    stages: VIDEO_RENDER_STAGES,

    // Actions
    startRender,
    resetVideo,
    buildImageUrls,
  };
}
