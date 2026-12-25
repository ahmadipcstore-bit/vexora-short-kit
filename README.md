# vexora-short (v1.6.1, 2026-12-25)

Short cinematic 3D Instagram videos for **VEXORA** (@vexora_ir_). Read `SKILL.md` first (hard rules + doc map).

```
VX=$(pwd)/bin/vx.py
python3 $VX doctor
python3 $VX new work/my_topic --slug my_topic
python3 $VX ingest work/my_topic https://en.wikipedia.org/wiki/…            # + --as extra for more sources
#   write narration.js, src/facts.md, brief.md, story.js   (see examples/phone_camera)
python3 $VX script work/my_topic ; python3 $VX verify work/my_topic
python3 $VX hdri work/my_topic studio_small_09 ; python3 $VX music work/my_topic oga:calm-ambient-2-synthwave-15k
python3 $VX tts work/my_topic ; python3 $VX align work/my_topic
python3 $VX look work/my_topic ; python3 $VX check work/my_topic ; python3 $VX beatstills work/my_topic ; python3 $VX preview work/my_topic
python3 $VX mix work/my_topic
python3 $VX chunk work/my_topic     # repeat until FRAMES DONE
python3 $VX encode work/my_topic    # repeat until ENCODE DONE
python3 $VX assemble work/my_topic ; python3 $VX motion work/my_topic ; python3 $VX frames work/my_topic 1 20 40 60
python3 $VX deliver work/my_topic
```

Layout
```
SKILL.md  README.md
bin/      vx.py (CLI), brand.py (logo → transparent emblem + full logo)
lib/      vx_engine.js (timeline, beats, layers) · vx_three.js (renderer, PBR presets, background, cameras)
          vx_labels.js (diegetic keywords) · vx_hud.js (logo, subtitles, progress, end sequence) · cine_kit.js · procedural/ · fonts/ · vendor/three (r170 + addons)
templates/project/  index.html meta.js narration.js story.js   templates/brief.md facts.md
assets/   brand/ (logo source + processed) · sfx/ (synthesised)
docs/     00–07
vendor/   lesson-video/bin/lv.py · world-video/bin/{ingest.py, assets.py}  (copied; the kit needs no sibling toolkit)
examples/phone_camera/   v1.3 reference project (story.js, brief.md, narration.js, timing.js, prep_textures.py — predates v1.4/v1.5 vx_studio/vx_devices/Scenario; no final mp4 shipped)
```

## v1.6.1 (2026-12-25)
- `bin/vx.py`: image mode fix — all 7 pixel-reading `Image.open()` sites now `.convert('RGB')` / `.convert('L')` right after open. `VERSION` file added at the root.

## v1.6 additions (built on v1.5)
- Depth & Concept Gates: locked 3-stage checkpoints, `so-what` filter, `mute test`, mandatory `A → B` state change in `V0..Vn`, binary `evidence check`, and separate `critic flaws` pass (enforced mechanically by `vx.py script` and `templates/brief.md`).
- Bug-fix & portability pass: full UTF-8 I/O, Windows-safe `js()`/`ingest.py` paths, word-boundary `QWORDS` (ZWNJ-safe), comma-stripped number verification, HTTP 429 retry vs daily quota split, `BeautifulSoup` music licence parser, direct JPEG capture at `ss=1.0`, unique temp file in `cmd_assemble`, atomic upload staging + job pruning + cross-platform `/kill` in `agent.py`, relative path in `mix_nobrowser.py`.
- Docs cleanup: renamed `vendor/*/SKILL.md` → `VENDOR_NOTES.txt`, aligned `cover.jpg` rule across `SKILL.md` and `docs/00-pipeline.md`, full 64-char SHA-256 `MANIFEST.txt`.

## v1.5 package additions
- `INSTALL.md`: setup for Linux and Windows (CMD), GPU flags, Gemini key.
- `requirements.txt`: Python dependencies.
- `CHANGELOG.md`, `MANIFEST.txt` (every file with its SHA-256), `LICENSES.md`.
- `lib/brand/` (ready-made emblem and logo), `lib/data/ne_110m_land.js` (offline coastlines for `procedural/globe`).
- `tools/remote-render/`: optional render agent for a Windows PC with a GPU, plus the `vxr.py` client.
- `tools/dryrun/`: a node-only dry-run harness (fake DOM, no browser) that catches JS errors and checks label positions before any render.
