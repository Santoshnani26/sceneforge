"""
SceneForge Video Engine
=======================
Converts storyboard JSON + images into a rendered MP4 video.
Pipeline: Images → Ken Burns clips → Text overlays → Merge → Voiceover → Final MP4

Dependencies:
    pip install moviepy==1.0.3 Pillow requests numpy
    apt-get install ffmpeg  (or brew install ffmpeg)
"""

import os
import json
import uuid
import logging
import tempfile
import textwrap
import urllib.request
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import requests

# MoviePy — lazy import so server starts even if not installed
try:
    from moviepy.editor import (
        ImageClip, TextClip, CompositeVideoClip, VideoFileClip,
        AudioFileClip, concatenate_videoclips, CompositeAudioClip,
        ColorClip
    )
    from moviepy.audio.AudioClip import AudioArrayClip
    MOVIEPY_OK = True
except ImportError:
    MOVIEPY_OK = False
    logging.warning("moviepy not installed – video rendering unavailable")

log = logging.getLogger("video_engine")
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

# ─── Config ───────────────────────────────────────────────────────────────────

VIDEO_W, VIDEO_H = 1280, 720          # 720p 16:9
FPS               = 24
FONT_DIR          = Path(__file__).parent / "fonts"
OUTPUT_DIR        = Path(__file__).parent / "outputs"
OUTPUT_DIR.mkdir(exist_ok=True)

DEFAULT_FONT  = str(FONT_DIR / "Inter-Bold.ttf")  if (FONT_DIR / "Inter-Bold.ttf").exists() else None
DEFAULT_MUSIC = str(Path(__file__).parent / "assets" / "ambient.mp3")

# Unsplash source for fallback images (no API key needed)
UNSPLASH_URL = "https://source.unsplash.com/1280x720/?{keywords}&sig={sig}"


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _parse_duration(dur_str: str, default: float = 4.0) -> float:
    """Parse '5s', '2.5s', '10' → float seconds."""
    if not dur_str:
        return default
    s = str(dur_str).strip().rstrip("s").strip()
    try:
        return max(2.0, float(s))
    except ValueError:
        return default


def _fetch_image(url: str, width: int = VIDEO_W, height: int = VIDEO_H) -> np.ndarray:
    """Download image from URL and return as numpy RGBA array."""
    try:
        response = requests.get(url, timeout=12, stream=True)
        response.raise_for_status()
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as f:
            for chunk in response.iter_content(8192):
                f.write(chunk)
            tmp = f.name
        img = Image.open(tmp).convert("RGBA").resize((width, height), Image.LANCZOS)
        os.unlink(tmp)
        return np.array(img)
    except Exception as e:
        log.warning(f"Image fetch failed ({url[:60]}…): {e} — using gradient fallback")
        return _gradient_frame(width, height)


def _gradient_frame(w: int, h: int, idx: int = 0) -> np.ndarray:
    """Create a cinematic gradient placeholder frame."""
    palettes = [
        [(20, 24, 50), (60, 80, 140)],
        [(40, 15, 60), (100, 40, 120)],
        [(10, 35, 50), (20, 90, 120)],
        [(50, 20, 10), (140, 60, 30)],
    ]
    c1, c2 = palettes[idx % len(palettes)]
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    for i in range(h):
        t = i / h
        arr[i, :, 0] = int(c1[0] + t * (c2[0] - c1[0]))
        arr[i, :, 1] = int(c1[1] + t * (c2[1] - c1[1]))
        arr[i, :, 2] = int(c1[2] + t * (c2[2] - c1[2]))
        arr[i, :, 3] = 255
    return arr


def _make_frame_array(img_array: np.ndarray) -> np.ndarray:
    """Ensure array is RGB uint8 for moviepy."""
    if img_array.shape[2] == 4:
        img_array = img_array[:, :, :3]
    return img_array.astype(np.uint8)


def _pil_text_overlay(
    frame: np.ndarray,
    text: str,
    position: str = "bottom",   # "top" | "bottom" | "center"
    font_size: int = 42,
    bg_opacity: int = 170,
) -> np.ndarray:
    """Burn subtitle / title text onto a frame using PIL."""
    img = Image.fromarray(frame).convert("RGBA")
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Load font
    try:
        font = ImageFont.truetype(DEFAULT_FONT, font_size) if DEFAULT_FONT else ImageFont.load_default()
    except Exception:
        font = ImageFont.load_default()

    # Wrap text
    max_chars = max(20, VIDEO_W // (font_size // 2))
    lines = textwrap.wrap(text, width=max_chars)
    line_h = font_size + 8
    block_h = line_h * len(lines) + 24
    block_w = VIDEO_W

    # Position
    if position == "top":
        y0 = 20
    elif position == "center":
        y0 = (VIDEO_H - block_h) // 2
    else:  # bottom
        y0 = VIDEO_H - block_h - 20

    # Draw semi-transparent background bar
    draw.rectangle([0, y0 - 8, block_w, y0 + block_h], fill=(0, 0, 0, bg_opacity))

    # Draw each line centered
    for i, line in enumerate(lines):
        bbox = draw.textbbox((0, 0), line, font=font)
        tw = bbox[2] - bbox[0]
        x = (VIDEO_W - tw) // 2
        y = y0 + i * line_h + 12
        # Shadow
        draw.text((x + 2, y + 2), line, font=font, fill=(0, 0, 0, 200))
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))

    composite = Image.alpha_composite(img, overlay).convert("RGB")
    return np.array(composite)


# ─── Scene Clip Builder ───────────────────────────────────────────────────────

def create_scene_clip(
    scene: dict,
    scene_idx: int,
    image_url: Optional[str] = None,
    ken_burns: bool = True,
    add_subtitle: bool = True,
) -> "ImageClip":
    """
    Build a single MoviePy clip for one storyboard scene.

    Args:
        scene:       Storyboard scene dict with keys: visual, textOverlay, duration …
        scene_idx:   0-based index (used for colour fallback, animation direction)
        image_url:   Pre-fetched Unsplash/DALL-E URL; auto-derived if None
        ken_burns:   Apply slow zoom / pan
        add_subtitle: Burn textOverlay onto clip

    Returns:
        moviepy ImageClip (with audio channel if subtitles embedded)
    """
    if not MOVIEPY_OK:
        raise RuntimeError("moviepy not installed")

    duration = _parse_duration(scene.get("duration", "4s"))
    visual_kw = scene.get("visualKeywords", scene.get("visual", "cinematic landscape"))
    subtitle  = scene.get("textOverlay", "")
    narration = scene.get("narration", "")

    # ── 1. Fetch or generate image ───────────────────────────────────────────
    if image_url:
        frame = _fetch_image(image_url)
    else:
        kw = urllib.parse.quote_plus(str(visual_kw).split(",")[0].strip())
        url = UNSPLASH_URL.format(keywords=kw, sig=scene_idx * 7 + 13)
        frame = _fetch_image(url)

    rgb = _make_frame_array(frame)

    # ── 2. Burn text overlay ─────────────────────────────────────────────────
    display_text = subtitle or (narration[:80] + "…" if len(narration) > 80 else narration)
    if add_subtitle and display_text:
        rgb = _pil_text_overlay(rgb, display_text, position="bottom", font_size=38)

    # ── 3. Ken Burns effect (slow zoom) ──────────────────────────────────────
    if ken_burns:
        clip = _apply_ken_burns(rgb, duration, scene_idx)
    else:
        clip = ImageClip(rgb).set_duration(duration)

    # ── 4. Fade in / out ─────────────────────────────────────────────────────
    clip = clip.fadein(0.5).fadeout(0.5)

    log.info(f"  Scene {scene_idx+1}: '{scene.get('title','')[:40]}' → {duration:.1f}s clip")
    return clip


def _apply_ken_burns(frame: np.ndarray, duration: float, idx: int) -> "ImageClip":
    """
    Animate a still frame with a slow zoom-in or zoom-out (Ken Burns effect).
    Uses a frame-by-frame generator for smooth motion.
    """
    h, w = frame.shape[:2]
    zoom_in = (idx % 2 == 0)   # alternate directions
    scale_start = 1.05 if zoom_in else 1.15
    scale_end   = 1.15 if zoom_in else 1.05

    # Pan direction: slight drift
    pan_x = 0.02 * (1 if idx % 4 < 2 else -1)
    pan_y = 0.01 * (1 if idx % 3 == 0 else -1)

    def make_frame(t: float) -> np.ndarray:
        progress = t / duration  # 0 → 1
        scale = scale_start + (scale_end - scale_start) * progress
        ox = int(pan_x * w * progress)
        oy = int(pan_y * h * progress)

        new_w = int(w * scale)
        new_h = int(h * scale)

        # Resize frame
        pil = Image.fromarray(frame).resize((new_w, new_h), Image.BILINEAR)
        arr = np.array(pil)

        # Crop back to original size, centred with pan offset
        cx = (new_w - w) // 2 + ox
        cy = (new_h - h) // 2 + oy
        cx = max(0, min(cx, new_w - w))
        cy = max(0, min(cy, new_h - h))
        return arr[cy:cy+h, cx:cx+w, :3].astype(np.uint8)

    from moviepy.video.VideoClip import VideoClip
    return VideoClip(make_frame, duration=duration)


# ─── Audio ────────────────────────────────────────────────────────────────────

def generate_tts_audio(text: str, output_path: str, lang: str = "en") -> Optional[str]:
    """
    Generate TTS voiceover using Google Translate TTS (no key required).
    For production, swap with ElevenLabs API.

    Returns path to saved .mp3 or None on failure.
    """
    try:
        # Google Translate TTS (unofficial, for demo)
        import urllib.parse
        safe = urllib.parse.quote(text[:200])
        url = (
            f"https://translate.google.com/translate_tts"
            f"?ie=UTF-8&q={safe}&tl={lang}&client=tw-ob"
        )
        headers = {"User-Agent": "Mozilla/5.0"}
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as resp:
            with open(output_path, "wb") as f:
                f.write(resp.read())
        log.info(f"  TTS saved → {output_path}")
        return output_path
    except Exception as e:
        log.warning(f"  TTS failed: {e}")
        return None


def generate_elevenlabs_tts(
    text: str,
    output_path: str,
    api_key: str,
    voice_id: str = "21m00Tcm4TlvDq8ikWAM",  # Rachel
) -> Optional[str]:
    """
    ElevenLabs TTS — production quality.
    Set ELEVENLABS_API_KEY env var and call this instead of generate_tts_audio().
    """
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    headers = {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": api_key,
    }
    body = {
        "text": text,
        "model_id": "eleven_monolingual_v1",
        "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
    }
    try:
        r = requests.post(url, json=body, headers=headers, timeout=30)
        r.raise_for_status()
        with open(output_path, "wb") as f:
            f.write(r.content)
        log.info(f"  ElevenLabs TTS saved → {output_path}")
        return output_path
    except Exception as e:
        log.warning(f"  ElevenLabs TTS failed: {e}")
        return None


def _build_silence(duration: float, fps: int = 44100) -> "AudioArrayClip":
    """Create a silent AudioArrayClip as placeholder."""
    samples = np.zeros((int(duration * fps), 2))
    return AudioArrayClip(samples, fps=fps)


def merge_audio(
    video_clip,
    voiceover_path: Optional[str],
    music_path:     Optional[str],
    music_volume:   float = 0.12,
):
    """
    Attach voiceover and optional background music to a video clip.
    Music is looped and ducked under the voiceover.
    """
    audio_tracks = []

    if voiceover_path and os.path.exists(voiceover_path):
        vo = AudioFileClip(voiceover_path).subclip(0, min(
            AudioFileClip(voiceover_path).duration,
            video_clip.duration
        ))
        audio_tracks.append(vo)

    if music_path and os.path.exists(music_path):
        music_dur = video_clip.duration
        music = AudioFileClip(music_path).volumex(music_volume)
        if music.duration < music_dur:
            # Loop
            loops = int(music_dur / music.duration) + 1
            from moviepy.audio.AudioClip import concatenate_audioclips
            music = concatenate_audioclips([music] * loops).subclip(0, music_dur)
        else:
            music = music.subclip(0, music_dur)
        audio_tracks.append(music)

    if not audio_tracks:
        return video_clip

    if len(audio_tracks) == 1:
        return video_clip.set_audio(audio_tracks[0])

    combined = CompositeAudioClip(audio_tracks)
    return video_clip.set_audio(combined)


# ─── Scene Text Clip (closing card) ──────────────────────────────────────────

def add_text_overlay(
    base_clip,
    text: str,
    position: tuple = ("center", "bottom"),
    font_size: int = 40,
    duration: Optional[float] = None,
):
    """
    Add a TextClip on top of an existing clip (MoviePy TextClip approach).
    Falls back gracefully if ImageMagick is missing.
    """
    try:
        tc = (
            TextClip(
                text,
                fontsize=font_size,
                color="white",
                stroke_color="black",
                stroke_width=2,
                method="caption",
                size=(VIDEO_W - 80, None),
            )
            .set_position(position)
            .set_duration(duration or base_clip.duration)
            .fadein(0.3)
            .fadeout(0.3)
        )
        return CompositeVideoClip([base_clip, tc])
    except Exception as e:
        log.warning(f"  TextClip skipped (ImageMagick missing?): {e}")
        return base_clip


# ─── Main Render Pipeline ─────────────────────────────────────────────────────

def render_final_video(
    storyboard: dict,
    script:     dict,
    image_urls: Optional[list] = None,
    output_filename: Optional[str] = None,
    use_tts:    bool = True,
    tts_lang:   str  = "en",
    elevenlabs_key: Optional[str] = None,
    music_path: Optional[str] = None,
    job_id:     Optional[str] = None,
) -> dict:
    """
    Full render pipeline.

    Args:
        storyboard:   {'scenes': [...]}  — from storyboard generator
        script:       {'scenes': [...], 'hook': '...', ...}
        image_urls:   Parallel list of image URLs for each scene
        output_filename: e.g. 'output.mp4'
        use_tts:      Generate voiceover from script narration
        tts_lang:     BCP-47 language code
        elevenlabs_key: If set, use ElevenLabs instead of Google TTS
        music_path:   Path to background music .mp3
        job_id:       Unique job identifier (auto-generated if None)

    Returns:
        {'status': 'ok', 'video_path': '...', 'duration': float, 'scenes': int}
    """
    if not MOVIEPY_OK:
        return {"status": "error", "message": "moviepy not installed. Run: pip install moviepy==1.0.3"}

    job_id = job_id or str(uuid.uuid4())[:8]
    log.info(f"[{job_id}] Starting render pipeline…")

    scenes_sb = storyboard.get("scenes", [])
    scenes_sc = script.get("scenes", [])
    n_scenes  = len(scenes_sb)

    if n_scenes == 0:
        return {"status": "error", "message": "No scenes in storyboard"}

    with tempfile.TemporaryDirectory() as tmpdir:
        tmpdir = Path(tmpdir)

        # ── Step 1: Build individual scene clips ────────────────────────────
        log.info(f"[{job_id}] Building {n_scenes} scene clips…")
        clips = []
        for i, scene in enumerate(scenes_sb):
            url = (image_urls[i] if image_urls and i < len(image_urls) else None)
            try:
                clip = create_scene_clip(scene, i, image_url=url, ken_burns=True, add_subtitle=True)
                clips.append(clip)
            except Exception as e:
                log.error(f"  Scene {i+1} failed: {e} — inserting placeholder")
                fallback = _gradient_frame(VIDEO_W, VIDEO_H, i)
                clips.append(ImageClip(_make_frame_array(fallback)).set_duration(4).fadein(0.4).fadeout(0.4))

        # ── Step 2: Concatenate all scenes ──────────────────────────────────
        log.info(f"[{job_id}] Concatenating scenes…")
        final_video = concatenate_videoclips(clips, method="compose")

        # ── Step 3: Voiceover ────────────────────────────────────────────────
        if use_tts:
            log.info(f"[{job_id}] Generating voiceover…")
            narration_parts = []
            for s in scenes_sc:
                if s.get("narration"):
                    narration_parts.append(s["narration"])
                for d in s.get("dialogue", []):
                    if d.get("line"):
                        narration_parts.append(d["line"])
            full_narration = " ".join(narration_parts)

            if full_narration:
                vo_path = str(tmpdir / f"vo_{job_id}.mp3")
                if elevenlabs_key:
                    vo_result = generate_elevenlabs_tts(full_narration, vo_path, elevenlabs_key)
                else:
                    vo_result = generate_tts_audio(full_narration, vo_path, lang=tts_lang)

                if vo_result:
                    final_video = merge_audio(
                        final_video,
                        voiceover_path=vo_path,
                        music_path=music_path or (DEFAULT_MUSIC if os.path.exists(DEFAULT_MUSIC) else None),
                    )

        # ── Step 4: Render MP4 ───────────────────────────────────────────────
        out_name = output_filename or f"sceneforge_{job_id}.mp4"
        out_path = OUTPUT_DIR / out_name
        log.info(f"[{job_id}] Rendering → {out_path}  ({final_video.duration:.1f}s)")

        final_video.write_videofile(
            str(out_path),
            fps=FPS,
            codec="libx264",
            audio_codec="aac",
            preset="fast",
            ffmpeg_params=["-crf", "23"],
            logger=None,
        )

        total_dur = final_video.duration
        final_video.close()
        for c in clips:
            c.close()

    log.info(f"[{job_id}] ✓ Done — {out_path} ({total_dur:.1f}s, {n_scenes} scenes)")
    return {
        "status": "ok",
        "video_path": str(out_path),
        "video_url": f"/outputs/{out_name}",
        "duration": round(total_dur, 2),
        "scenes": n_scenes,
        "job_id": job_id,
    }


# ─── CLI test ─────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import urllib.parse

    SAMPLE_STORYBOARD = {
        "scenes": [
            {"title": "Opening", "duration": "4s", "visual": "A lone astronaut floating above Earth at sunrise", "textOverlay": "The Beginning", "visualKeywords": "astronaut, earth, space, sunrise", "cameraAngle": "Wide Shot"},
            {"title": "Discovery", "duration": "5s", "visual": "Ancient ruins revealed by receding ocean waves", "textOverlay": "What We Found", "visualKeywords": "ancient ruins, ocean, mystery", "cameraAngle": "Crane Shot"},
            {"title": "Climax", "duration": "4s", "visual": "City skyline at night, lights flickering", "textOverlay": "The Future", "visualKeywords": "city skyline, night, future", "cameraAngle": "Time-lapse"},
        ]
    }

    SAMPLE_SCRIPT = {
        "scenes": [
            {"narration": "In the vast silence of space, humanity found its answer.", "dialogue": []},
            {"narration": "Ancient civilisations left clues we are only now beginning to decode.", "dialogue": []},
            {"narration": "The future belongs to those brave enough to build it.", "dialogue": []},
        ]
    }

    result = render_final_video(SAMPLE_STORYBOARD, SAMPLE_SCRIPT, use_tts=False)
    print(json.dumps(result, indent=2))
