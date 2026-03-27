// ============================================================
//  SceneForge — App.jsx  (Root Component)
//  File: frontend/src/App.jsx
//
//  This file is intentionally thin. It only:
//    1. Holds top-level state (active tab, form fields)
//    2. Instantiates the two custom hooks
//    3. Renders the Navbar + the correct tab component
//
//  All logic lives in:   src/hooks/
//  All UI pieces live in: src/components/
//  All styles live in:    src/styles/
// ============================================================

import { useState } from "react";

// ── Styles ───────────────────────────────────────────────────
import "./globals.css";
import "./components.css";

// ── Custom hooks (business logic) ────────────────────────────
import { useScriptGenerator } from "./hooks/useScriptGenerator.js";
import { useVideoRenderer } from "./hooks/useVideoRenderer.js";

// ── Shared UI components ─────────────────────────────────────
import { Navbar } from "./components/UI.jsx";

// ── Tab components (one file per screen) ─────────────────────
import GenerateTab   from "./components/GenerateTab.jsx";
import StoryboardTab from "./components/StoryboardTab.jsx";
import ScriptTab     from "./components/ScriptTab.jsx";
import VideoTab      from "./components/VideoTab.jsx";
import ExportTab     from "./components/ExportTab.jsx";

// ── Default form values ───────────────────────────────────────
const DEFAULT_FORM = {
  topic:    "",
  genre:    "Documentary",
  tone:     "Cinematic",
  duration: "60 seconds",
  lang:     "English",
  format:   "YouTube",
};

// ── Root component ────────────────────────────────────────────

export default function App() {
  // Active navigation tab
  const [tab, setTab] = useState("generate");

  // Viral mode toggle (global, affects generation prompt)
  const [viralMode, setViralMode] = useState(false);

  // Form state for the Studio tab
  const [form, setFormRaw] = useState(DEFAULT_FORM);

  // Convenience setter: setForm("topic", "hello")
  function setForm(field, value) {
    setFormRaw(prev => ({ ...prev, [field]: value }));
  }

  // ── Hook instances ────────────────────────────────────────

  // Handles Claude API calls: script → storyboard → suggestions
  const generator = useScriptGenerator();

  // Handles Python backend calls: render job + polling
  const renderer  = useVideoRenderer();

  // ── Derived state shortcuts ───────────────────────────────

  const { script, storyboard } = generator;

  // ── Trigger generation ───────────────────────────────────

  async function handleGenerate() {
    const result = await generator.generate({ ...form, viralMode });
    if (result?.success) {
      setTab("storyboard");  // Auto-navigate on success
    }
  }

  // ── Render ────────────────────────────────────────────────

  return (
    <>
      {/* Fixed background gradient mesh */}
      <div className="bg-mesh" />

      {/* App shell */}
      <div style={{ position: "relative", zIndex: 1, minHeight: "100vh" }}>

        {/* Sticky navigation bar */}
        <Navbar
          tab={tab}
          setTab={setTab}
          viralMode={viralMode}
          setViralMode={setViralMode}
          hasVideo={!!renderer.videoUrl}
        />

        {/* Page content */}
        <div className="container" style={{ paddingTop: 28, paddingBottom: 64 }}>

          {tab === "generate" && (
            <GenerateTab
              form={form}
              setForm={setForm}
              viralMode={viralMode}
              setViralMode={setViralMode}
              onGenerate={handleGenerate}
              generator={generator}
              script={script}
              storyboard={storyboard}
              onViewStoryboard={() => setTab("storyboard")}
              onViewVideo={() => setTab("video")}
            />
          )}

          {tab === "storyboard" && (
            <StoryboardTab
              script={script}
              storyboard={storyboard}
              onGenerate={() => setTab("generate")}
              onVideo={() => setTab("video")}
              onExport={() => setTab("export")}
            />
          )}

          {tab === "script" && (
            <ScriptTab
              script={script}
              genre={form.genre}
              tone={form.tone}
              lang={form.lang}
              onGenerate={() => setTab("generate")}
            />
          )}

          {tab === "video" && (
            <VideoTab
              script={script}
              storyboard={storyboard}
              renderer={renderer}
              onGenerate={() => setTab("generate")}
            />
          )}

          {tab === "export" && (
            <ExportTab
              script={script}
              storyboard={storyboard}
              videoUrl={renderer.videoUrl}
              meta={{ genre: form.genre, tone: form.tone, duration: form.duration, topic: form.topic }}
              onVideo={() => setTab("video")}
            />
          )}

        </div>
      </div>
    </>
  );
}
