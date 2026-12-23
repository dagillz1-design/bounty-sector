# Project handoff

- Authoritative source: `sites/syndicate/`. The root copy was not changed in Phase 10 and is behind.
- Branch: `phase-10-progression-overhaul`, targeting `main`.
- Done: Phases 10A, 10B and 10C. Rules, results and known issues are in [PHASE_10.md](PHASE_10.md).
- Not started: later phases.
- Publishing: the live game is on ChatGPT Sites. A push or merge does not update it.
- Keep `syndicate-account-v7`, `syndicate-account-v7-previous` and `outer-rim-intro` unchanged.
- `maxout-audit/` is the baseline before Phase 10A. `phase10-audit/` holds the 10A runs `phase10-audit/10b/` the 10B runs and `phase10-audit/10c/` the 10C runs.
- Older browser scripts expect Chromium at `/usr/bin/chromium` and most expect the game on port 3000.
