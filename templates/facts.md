# Facts used in the video (the ONLY facts the narration may state)

Rules: one row per claim. `sent` = the narration sentence index(es) (0-based) the claim is spoken in.
F-rows need a VERBATIM quote (original language) from src/source.txt or src/extra_*.txt; join non-adjacent parts with " … ".
R-rows mark sentences that state no fact (hook rhetoric, transitions); keep them honest — no hidden claims.
Every content sentence must be covered; every number or quantity word spoken must appear in a claim. `vx.py verify` enforces this.

| id | sent | claim (as narrated) | quote from source (verbatim) | source |
|---|---|---|---|---|
| F1 | 1 |  |  |  |
| R1 | 0 | hook (no factual claim) | — | — |
