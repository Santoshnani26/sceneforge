// ============================================================
//  SceneForge — API Utilities
//  File: frontend/src/utils/api.js
//  Purpose: All network calls — Claude AI, Python Video API,
//           job polling. Import these functions anywhere.
// ============================================================

// ── Config ──────────────────────────────────────────────────

export const CLAUDE_MODEL  = "claude-sonnet-4-20250514";
export const PYTHON_API    = "http://localhost:8000";   // Change in production
export const POLL_INTERVAL = 1800;                       // ms between job polls

// ── Claude AI (streaming) ───────────────────────────────────

/**
 * Call Claude API with streaming.
 * @param {string}   systemPrompt - System/context instructions
 * @param {string}   userPrompt   - The user message
 * @param {Function} onStream     - Called with full accumulated text on each chunk
 * @returns {Promise<string>}     Full final response text
 */
export async function callClaude(systemPrompt, userPrompt, onStream) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model:      CLAUDE_MODEL,
      max_tokens: 4000,
      stream:     true,
      system:     systemPrompt,
      messages:   [{ role: "user", content: userPrompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
  }

  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText  = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const rawChunk = decoder.decode(value);

    for (const line of rawChunk.split("\n")) {
      if (!line.startsWith("data: ")) continue;
      try {
        const parsed = JSON.parse(line.slice(6));
        if (parsed.type === "content_block_delta" && parsed.delta?.text) {
          fullText += parsed.delta.text;
          onStream?.(fullText);
        }
      } catch {
        // Ignore malformed SSE chunks
      }
    }
  }

  return fullText;
}

// ── Python Video API ─────────────────────────────────────────

/**
 * POST to the Python FastAPI video backend.
 * @param {string} endpoint - e.g. "/api/generate-video"
 * @param {object} body     - JSON payload
 * @returns {Promise<object>}
 */
export async function callVideoAPI(endpoint, body) {
  const response = await fetch(`${PYTHON_API}${endpoint}`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Video API ${response.status}: ${errText}`);
  }

  return response.json();
}

/**
 * Poll a render job's status.
 * @param {string} jobId - Job ID returned by /api/generate-video
 * @returns {Promise<{ status, progress, message, result }>}
 */
export async function pollJob(jobId) {
  const response = await fetch(`${PYTHON_API}/api/job/${jobId}`);

  if (!response.ok) {
    throw new Error(`Poll error ${response.status}`);
  }

  return response.json();
}

// ── JSON parsing helper ──────────────────────────────────────

/**
 * Safely parse JSON from Claude's response (handles markdown code fences).
 * @param {string} text - Raw Claude response
 * @returns {object|null}
 */
export function safeParseJSON(text) {
  try {
    // First try: strip ```json ... ``` fences
    const fenceMatch = text.match(/```json\s*([\s\S]*?)```/);
    if (fenceMatch) return JSON.parse(fenceMatch[1]);

    // Second try: find first { ... } block
    const braceMatch = text.match(/(\{[\s\S]*\})/);
    if (braceMatch) return JSON.parse(braceMatch[1]);

    // Third try: parse the whole string
    return JSON.parse(text);
  } catch {
    return null;
  }
}
export async function generateScript(topic) {
  const res = await fetch("http://localhost:8000/api/generate-script", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ topic })
  });

  return res.json();
}