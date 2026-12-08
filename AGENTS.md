# AGENTS.md — SC Control Center

**Read `docs/ai-handoff/README.md` first** (mission, rules, current state, reading order). Open decisions and the progress log: `docs/ai-handoff/OPEN_QUESTIONS_AND_STATUS.md`.

## Context
Internal web app for the Security Compliance (SC) consulting team. It automates document work across the engagement lifecycle (Manload → Proposal → Kick-off → Audit → Report → CAR → Policy pack) using a **local** AI, so client data never leaves company control. First milestone (MVP): SOW → Manloading Plan on a local model.

## Hard rules
- Do not open, print, log or commit `.env`, `data/`, `*.sqlite*`, or the sibling `Example/` and `Ref/` folders (real client material) unless the owner explicitly asks in the current session — and then only the minimum needed. Use anonymized fixtures.
- No cloud AI for project data. Keep the server bound to `127.0.0.1`.
- Never let the LLM compute totals, dates or counts; compute in code. LLM output that becomes data must be JSON-schema validated, carry source + confidence, and use `null` for unknowns.
- AI drafts, humans decide: nothing is auto-issued to a client.
- Fill the firm's real Office templates; do not regenerate documents from scratch.
- Small, reviewable changes, each with a test or eval case. Log progress in `OPEN_QUESTIONS_AND_STATUS.md`. Do not commit unless asked.

## Code map
- `server.js` — Express API, auth/roles, project ACL, AI calls (currently OpenAI; to be replaced, ROADMAP Phase 1)
- `server/documents.js` — DOCX/XLSX/PPTX/PDF import and export; `server/templates/` — policy master templates
- `shared/` — Manload role slots and master-template field maps (used by server and UI)
- `src/*.jsx` — React UI (Planning, Audit, Project Documents, auth)
- `docs/` — design docs; `docs/ai-handoff/` — the plan

## Run
See `README.md`. Known issues (ROADMAP P0-1): it needs Node ≥ 22.5 although `package.json` says `>=20`, and its run steps (port 5173) do not match `npm run dev`.
