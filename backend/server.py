# ============================================================
# SceneForge API Server (NVIDIA API - CLEAN & READY)
# ============================================================

from dotenv import load_dotenv
load_dotenv()

import os
import uuid
import asyncio
import logging
import traceback

# ── NVIDIA API (OpenAI-compatible) ──────────────────────────
from openai import OpenAI

client = OpenAI(
    api_key=os.getenv("NVIDIA_API_KEY"),
    base_url="https://integrate.api.nvidia.com/v1"
)

# ── FastAPI Setup ───────────────────────────────────────────
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional, List
from concurrent.futures import ThreadPoolExecutor

# ── Video Engine ─────────────────────────────────────────────
from video_engine import render_final_video, OUTPUT_DIR

# ── App Setup ────────────────────────────────────────────────
app = FastAPI(title="SceneForge API", version="3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve output videos
OUTPUT_DIR.mkdir(exist_ok=True)
app.mount("/outputs", StaticFiles(directory=str(OUTPUT_DIR)), name="outputs")

# ── Logging ──────────────────────────────────────────────────
log = logging.getLogger("server")
logging.basicConfig(level=logging.INFO)

# ── Job Store ────────────────────────────────────────────────
_jobs = {}
_executor = ThreadPoolExecutor(max_workers=2)

# ── Models ───────────────────────────────────────────────────

class SceneModel(BaseModel):
    sceneNumber: Optional[int] = None
    title: Optional[str] = None
    duration: Optional[str] = "4s"
    visual: Optional[str] = None
    narration: Optional[str] = None

class ScriptModel(BaseModel):
    title: Optional[str] = None
    hook: Optional[str] = None
    scenes: Optional[List[SceneModel]] = []

class StoryboardModel(BaseModel):
    scenes: List[SceneModel]

class GenerateVideoRequest(BaseModel):
    storyboard: StoryboardModel
    script: ScriptModel

# ── ROOT ─────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"message": "SceneForge API (NVIDIA) is running 🚀"}

# ── NVIDIA Script Generation Endpoint ────────────────────────

@app.post("/api/generate-script")
async def generate_script(data: dict = Body(...)):
    topic = data.get("topic", "")

    try:
        prompt = f"""
Create a professional video script in JSON format for topic: {topic}

Return ONLY valid JSON:
{{
  "title": "...",
  "hook": "...",
  "scenes": [
    {{
      "sceneNumber": 1,
      "title": "...",
      "duration": "5s",
      "narration": "..."
    }}
  ]
}}
"""

        response = client.chat.completions.create(
            model="meta/llama-3.1-70b-instruct",
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional video script generator that ALWAYS returns valid JSON."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.6,
            max_tokens=1200,
            response_format={"type": "json_object"}  # ensures valid JSON
        )

        content = response.choices[0].message.content

        return {
            "success": True,
            "data": content
        }

    except Exception as e:
        log.error(str(e))
        return {"success": False, "error": str(e)}

# ── Health Check ─────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok"}

# ── Video Rendering Background Task ──────────────────────────

def _run_render(job_id: str, request_dict: dict):
    try:
        _jobs[job_id] = {
            "status": "running",
            "progress": 10,
            "message": "Rendering video..."
        }

        result = render_final_video(
            storyboard=request_dict["storyboard"],
            script=request_dict["script"]
        )

        _jobs[job_id] = {
            "status": "done",
            "progress": 100,
            "result": result
        }

    except Exception as e:
        tb = traceback.format_exc()
        log.error(tb)
        _jobs[job_id] = {
            "status": "error",
            "message": str(e)
        }

# ── Start Video Generation ───────────────────────────────────
@app.post("/api/generate-video")
async def generate_video(req: GenerateVideoRequest):
    job_id = str(uuid.uuid4())[:8]

    loop = asyncio.get_event_loop()
    loop.run_in_executor(_executor, _run_render, job_id, req.dict())

    return {"job_id": job_id}

# ── Job Status Endpoint ──────────────────────────────────────
@app.get("/api/job/{job_id}")
def get_job(job_id: str):
    if job_id not in _jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return _jobs[job_id]

# ── Run Server ───────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)