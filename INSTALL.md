# Install — vexora-short v2.1.0

## Needs
- Python 3.10+ (3.11–3.13 recommended), Node 18+, ffmpeg and ffprobe on PATH.
- `gltf-transform` and `gltfpack` (meshoptimizer) are vendored under `vendor/world-video/.node/node_modules/` — no npm install needed; `vx.py doctor` reports both.
- A Gemini API key in the env var `GEMINI_API_KEY` (TTS uses the Fenrir voice). Never put the key in a file inside the kit.

## Linux / macOS
```
pip install -r requirements.txt
python3 -m playwright install --with-deps chromium
python3 bin/vx.py doctor          # every line must say ok
```

## Windows (CMD)
```
py -m pip install -r requirements.txt
py -m playwright install chromium
set GEMINI_API_KEY=...your key...
set VX_GPU=1
set VX_ANGLE=d3d11
py bin\vx.py doctor
```
`VX_GPU=1` + `VX_ANGLE=d3d11` render through the GPU (NVIDIA/AMD). On a laptop, set Python and Chrome to "High performance" in Windows Graphics settings.
Run render commands ONE at a time (never in parallel). Repeat `chunk` until `FRAMES DONE` and `encode` until `ENCODE DONE`.

## New project
```
python3 bin/vx.py new work/<slug> --slug <slug>
```
Then follow `SKILL.md` (binding) and `docs/00-pipeline.md`. Worked example: `examples/phone_camera/`.

## Optional: render on another PC (tools/remote-render)
On the render PC, put `agent.py`, `START_AGENT.bat` and `start_agent.ps1` next to the kit folder and double-click `START_AGENT.bat`. It writes a random `.agent_token` on first run and opens a Cloudflare quick tunnel, then prints a `https://….trycloudflare.com` link.
On the agent machine, put that token in a file named `token` and the link in a file named `url`, both next to `vxr.py`. Then run `python3 vxr.py ping`, `upload <proj> <slug> --replace`, `run <slug> check`, `loop <slug> chunk "FRAMES DONE"`, `get …`.
Quick-tunnel links change every session. Never share the token.

## Optional: dry run without a browser (tools/dryrun)
`cd tools/dryrun && npm i three@0.170 && VX_PROJ=<project> STEP=0.0333 node --import ./register.mjs run.mjs` executes story.js against a fake DOM and repeats the `check` gates (beats, motion, labels, safe zones), so code errors are found before any render.
