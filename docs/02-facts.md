# 02 · Ingest + facts gate

```
$X ingest $P <input>                     # html | url | pdf | txt | '-' (stdin) → src/source.txt (+ raw snapshot, source.json)
$X ingest $P <url> --as extra            # every additional fetched source → src/extra_<hash>.txt (+ .json with url, fetched_at)
$X verify $P
```
(ingest = vendored world-video `ingest.py`; trafilatura for pages, pypdf for PDFs.)

## Research rule
Facts come from the given content. When the user gives only a topic (or the content needs a source), fetch real sources
(Wikipedia first, then primary/official pages), ingest each with `--as extra`, and quote them. Never state anything from memory.

## src/facts.md format
```
| id | sent | claim (as narrated) | quote from source (verbatim) | source |
| F1 | 1 | نور از چند عدسی پلاستیکی ریز رد می‌شود | lens design has evolved … to many molded plastic aspheric lens elements | Camera phone |
| R1 | 0 | hook (no factual claim) | — | — |
```
- `sent` = 0-based narration sentence index(es). Every content sentence (all but the CTA) must be covered by ≥1 row.
- Quotes are matched after normalisation (case, digits, Persian letters, whitespace). Wikipedia text contains citation marks
  like `[20]` — split the quote with ` … ` around them.
- Quantity words and digits spoken in the narration must appear in some claim (`QWORDS` list in vx.py).
- Add a "Visual-only facts" table for things you SHOW but do not say (e.g. microlenses, RGGB tile) — they also need a source.
- On-screen chip markings (e.g. «SoC», «COLUMN A/D») must not invent specs: generic words only.

## Gate
`VERIFY OK (N rows, M sentences)` is required before `tts` (TTS quota is precious — never voice an unverified script).
