import { useState } from "react";
import { SCRIPT_STAGES } from "../utils/constants.js";
import { generateScript } from "../utils/api.js";

export function useScriptGenerator() {
  // Output state
  const [script, setScript] = useState(null);
  const [storyboard, setStoryboard] = useState(null);
  const [suggestions, setSuggestions] = useState([]);

  // Progress state
  const [generating, setGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState("");

  // ── Main generation function ─────────────────────────────

  async function generate({ topic }) {
    if (!topic.trim()) return;

    setGenerating(true);
    setError("");
    setScript(null);
    setStoryboard(null);
    setSuggestions([]);
    setStreamText("");
    setStageIndex(1);
    setProgress(20);

    try {
      // 🔥 Call backend instead of Claude directly
      const result = await generateScript(topic);

      if (!result.success) {
        throw new Error(result.error || "Failed to generate script");
      }

      // Backend returns text → parse JSON safely
      let scriptData;

      try {
        scriptData = JSON.parse(result.data);
      } catch {
        scriptData = { title: topic, content: result.data };
      }

      setScript(scriptData);

      // (Optional) simple placeholder storyboard
      setStoryboard({
        scenes: [
          {
            sceneNumber: 1,
            visual: "Generated from script",
            duration: "5s",
          },
        ],
      });

      setProgress(100);
      setStageIndex(-1);

      return { success: true };

    } catch (err) {
      setError(err.message || "Generation failed");
      setStageIndex(-1);
      return { success: false, error: err.message };
    } finally {
      setGenerating(false);
    }
  }

  // ── Reset ────────────────────────────────────────────────

  function reset() {
    setScript(null);
    setStoryboard(null);
    setSuggestions([]);
    setError("");
    setProgress(0);
    setStageIndex(-1);
    setStreamText("");
  }

  return {
    script,
    storyboard,
    suggestions,
    generating,
    stageIndex,
    progress,
    streamText,
    error,
    stages: SCRIPT_STAGES,
    generate,
    reset,
  };
}