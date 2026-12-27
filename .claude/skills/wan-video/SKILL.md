---
name: wan-video
description: Generate free, local AI video clips (b-roll, backgrounds, motion) for Levlofit films with Wan2GP and Wan 2.2 on this laptop's RTX 5060. Use for any film, ad, reel or hero video that needs generated footage. Never a paid API.
---

# Local video generation (Wan2GP + Wan 2.2)

Owner choice 2026-12-01: generated footage is made locally and free. muapi.ai and other paid APIs are declined.

## Where things are
- Install: `C:\Projects\Wan2GP` (outside the repo), uv venv `.venv`, Python 3.11, PyTorch 2.10 + CUDA 13.
- Model: `ti2v_2_2` = Wan 2.2 TextImage2Video 5B (Apache-2.0), int8, about 14 GB in `ckpts/`.
- Licence: WanGP Community License. Outputs are ours; credit WanGP only if an output itself is sold.

## Make a clip (headless, Git Bash)
1. Write a settings JSON in `C:\Projects\Wan2GP\` (fields: docs/SETTINGS.md in that folder):
   ```json
   {
     "model_type": "ti2v_2_2",
     "prompt": "Cinematic vertical shot ..., warm orange light, deep graphite shadows, 35mm film look",
     "negative_prompt": "text, watermark, logo, blurry, low quality, distorted",
     "resolution": "704x1280",
     "video_length": 49,
     "num_inference_steps": 50,
     "seed": 11
   }
   ```
   Image to video: add `"image_start": "C:/path/still.png"` and `"video_prompt_type": "S"`.
2. Run it in the background (about 10 to 11 min per 2 s clip at 704x1280):
   ```bash
   cd /c/Projects/Wan2GP && PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe wgp.py --process my.json --output-dir outputs --verbose 1
   ```
3. Check frames before using a clip: `ffmpeg -i clip.mp4 -vf "select='not(mod(n\,12))',scale=240:-1,tile=5x1" -frames:v 1 sheet.png`, then look at it.

## What works, what does not (tested 2026-12-01)
- Native 704x1280 (or 1280x704) at 50 steps: clean, cinematic. Below that (480p, 30 steps) faces melt and objects merge.
- Best subjects: light, dust, smoke, equipment, places, hands-free motion, slow camera moves. People's faces and
  lifting form are weak at 5B: avoid close faces and never show exercise technique with generated people.
- Brand look: graphite shadows, one warm orange light (#FF6A1A family), film grain. No text in prompts: titles
  are added in HyperFrames, and the app is always the real app (screen recordings), never generated.
- 49 frames at 24 fps = 2 s. Longer clips multiply the time; prefer several 2 to 3 s shots cut together.

## Then
Cut and title in HyperFrames (`media/film`), compositing real app recordings over or between generated shots.
Keep generated clips in `media/film/gen/`.
