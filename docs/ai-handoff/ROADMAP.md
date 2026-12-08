# Roadmap

Effort figures are rough, for one developer working with an AI pair, and exist only to show relative size. **MVP = Phases 0–3 (≈ 6–8 weeks): the product owner's first step, SOW → Manload, end-to-end on a local model.** Total to Phase 7 ≈ 15–20 weeks (sum of the phase estimates).
Task IDs are referenced from other files. Mark progress in `OPEN_QUESTIONS_AND_STATUS.md`.

Definition of done for every task: code + automated test or eval case + docs updated + no real client data used + status log entry.

## Phase 0 — Hygiene & foundations (3–5 days)

| ID | Task | Acceptance |
|----|------|-----------|
| P0-1 | Align runtime: set `engines.node` to `>=22.5` (needs `node:sqlite`), add `.nvmrc`; verify README run steps work (README mentions port 5173 while `npm run dev` runs `node server.js`); drop or use the unused `concurrently` devDependency | clean clone → `npm i && npm run dev` works exactly as README says |
| P0-2 | Folder hygiene: delete Office lock files (`~$*`) in `Example/`, `Ref/`; de-duplicate `Ref` vs `Example` (and the stray `… copy.xlsx`); move real sample documents to an encrypted, non-synced location; confirm `.env`/`data/` never leave the machine; rotate any API key ever shared | listing shows no `~$` files, one canonical copy, no cloud-synced client files |
| P0-3 | Anonymization tool (`tools/anonymize/`) + synthetic fixtures (`fixtures/`): replace client/person/company names, emails, phones, addresses, project codes across DOCX/XLSX/PPTX; write 5+ synthetic SOWs (EN, TH, mixed) incl. messy ones | fixtures contain no real names (automated grep test) and keep the structure/quirks of the sample |
| P0-4 | Test infra: `node:test` (or vitest) + `npm test`, `npm run eval`; golden-file helpers for XLSX/DOCX | CI-less local run in < 2 min |
| P0-5 | Obtain product-owner decisions D-01…D-08 | recorded in `OPEN_QUESTIONS_AND_STATUS.md` |
| P0-6 | `docs/adr/` with ADR-001 local-first AI, ADR-002 dossier as single source, ADR-003 deterministic compute | merged |

## Phase 1 — Local AI engine (1–2 weeks)

| ID | Task | Acceptance |
|----|------|-----------|
| P1-1 | Runtime setup guide (LM Studio first; Ollama alt) + model bake-off script on the eval harness (E7 + a few E1 cases). Start from what is already installed (see `OPEN_QUESTIONS_AND_STATUS.md` §4) but include a stock instruct build and a 7–9B model | 2–3 candidate models compared; choice, provenance and licence logged |
| P1-2 | `server/llm` gateway, config, **egress guard**, `/api/ai/status` returns provider/model/loopback flag; UI badge "Local · offline-capable" | non-loopback URL refused without explicit flag (unit test) |
| P1-3 | Replace the 3 hard-wired OpenAI calls in `server.js` (audit documents, planning documents, chat); make `/api/ai/status` report the real provider; rewrite the chat system prompt for SC document work; keep OpenAI only as an opt-in provider with banner + per-request confirmation, subject to D-08 | chat and both document generators work with Wi-Fi off |
| P1-4 | Structured-output helper: JSON-schema constrained request, server-side validation, one retry with validation error | invalid JSON never reaches the DB |
| P1-5 | Prompt registry (`server/prompts/*.vN.md`), metadata-only AI audit log | no prompt/answer text in logs (test) |
| P1-6 | Concurrency 1 queue, timeouts, streaming, "model busy" UX | UI stays responsive during generation |
| P1-7 | Update README (AI section no longer says data goes to OpenAI by default) | README matches behaviour |
| P1-8 | Project-scoped document index: chunk extracted text, embed with BGE-M3 in bounded batches, persist vectors with source hashes and additive SQLite schema | repeatable indexing; re-index replaces old chunks; no cross-project rows; scanned/truncated sources are rejected |
| P1-9 | Semantic search API + UI with project ACL and per-document workflow-page permissions checked before retrieval; return source passages and provenance metadata | synthetic EN/TH retrieval tests pass; user cannot retrieve another project or an inaccessible document; search stays on loopback |
| P1-10 | Qwen grounded-answer endpoint + UI: send only retrieved passages, treat source text as untrusted, validate citations against exact source quotes and retry once | answer uses only visible retrieved sources; fabricated document/chunk IDs or quotes are rejected; insufficient evidence is explicit; prompt-injection fixture is ignored |

## Phase 2 — Project Dossier (≈ 2 weeks)

| ID | Task | Acceptance |
|----|------|-----------|
| P2-1 | Additive migrations: `clients`, engagement fields, `people`, `field_provenance`, `doc_dependencies`, `lint_results` | existing data intact; idempotent migration and cascade tests on a synthetic existing-schema DB; no real DB required for this test |
| P2-2 | `shared/fieldRegistry.json` generalizing `masterTemplateFields.json` (fieldId → dossier path → document locations) | every exporter placeholder is registered; confirmed mappings target Dossier columns; ambiguous template-only fields are explicitly flagged rather than guessed |
| P2-3 | Dossier service/API (get/patch with provenance + status) and a "Project overview" page showing all facts, source, status and conflicts | editing a fact once updates all consumers |
| P2-4 | Backfill from existing plan tables / Manload import into the dossier | old endpoints keep working |
| P2-5 | Stale-document detection and "regenerate" | change a fact → dependent docs flagged stale |
| P2-6 | Lint engine skeleton + L-01, L-03, L-05, L-12 | rules unit-tested on fixtures |

## Phase 3 — Step 1: SOW → Manload (2–3 weeks) — see `STEP1_SOW_TO_MANLOAD.md`

| ID | Task |
|----|------|
| P3-1 | `service_templates` + `activity_catalog` + seed from the sample ("ISO 27001 first cert") + admin UI |
| P3-2 | SOW extraction (`sow_extract.v1`) with quotes/confidence/status; EN/TH tests (E1) |
| P3-3 | Missing-info → customer questions (`sow_questions.v1`) |
| P3-4 | Sizing engine + editable rule tables + rationale chips; golden test reproduces sample (58 MD) |
| P3-5 | People directory + staffing suggestions (rules) + constraint parsing |
| P3-6 | Plan grid UI (phases × activities × role slots, onsite/offsite) |
| P3-7 | Validation rules M-01…M-10, approval gate integration |
| P3-8 | Exporter parity: both sheets, formulas intact, no `#VALUE!` |
| P3-9 | Tracking v1 (actual mandays, variance, utilisation) |
| P3-10 | Publish approved plan to dossier |
Acceptance: Step-1 criteria §10 of the Step-1 file.

## Phase 4 — Planning documents auto-fill (≈ 2 weeks)

| ID | Task | Acceptance |
|----|------|-----------|
| P4-1 | Timeline from `schedule_items` (WORKDAY math, holiday calendar, versions V1..Vn as snapshots) → real Timeline workbook | dates equal rule output; no stale hidden start cell (L-03) |
| P4-2 | Proposal: sections from dossier; AI drafts only tailored paragraphs (solution summary, comply-table rows) with citation to SOW text; boilerplate lives in versioned snippets per service type (fixes L-10) | no snippet from another service type appears |
| P4-3 | Kick-off deck, Org chart, Team Profile from dossier + people directory; AI may tailor a profile summary but never invents experience/certs | every statement traceable to a directory field |
| P4-4 | Cross-document consistency report page; lints L-02, L-06, L-08, L-09, L-15 | seeded drifts found (E4) |
| P4-5 | Auto-maintained revision/status tables | no duplicate rows (L-15) |

## Phase 5 — Audit pipeline (3–4 weeks)

| ID | Task | Acceptance |
|----|------|-----------|
| P5-1 | Audit Plan from scope + schedule; agenda builder maps topics → clauses/controls | dates equal the dossier; no remote/onsite contradiction (L-07) |
| P5-2 | Checklist generator: clauses 4–10 + Annex A 93 controls, expected evidence derived from the client's document register / policy pack codes, **one result vocabulary** (D-06), dashboard computed from rows | dashboard totals = row counts (L-13, L-16) |
| P5-3 | Audit-note capture: structured notes per agenda session with control tags; import of scanned/printed PDFs via local OCR (decision D-07); optional local dictation | a scanned note becomes searchable text offline |
| P5-4 | Note → finding drafting (`Requirement / Discrepancy / Evidence` + `Risk / Impact`), classification suggestion with rubric, citations to the control; auditor review/confirm UI | E3 targets met; nothing is issued unconfirmed |
| P5-5 | Findings table as single source → closing deck, report table, one CAR per finding with computed response/closure due dates (Minor 15/90 days, Major 15/30 days; confirm with owner — D-06) and fixed CAR cover/checkboxes (L-12) | counts equal everywhere |
| P5-6 | Report: baseline vs final deltas computed in code (e.g. compliance % per Annex domain), AI writes narrative from the numbers; needs gap-assessment data (not in sample folder) | no hand-typed percentages |
| P5-7 | Lints L-04, L-07, L-11, L-13, L-16 | pass on fixtures |

## Phase 6 — Policy/Procedure pack (2–3 weeks)

| ID | Task | Acceptance |
|----|------|-----------|
| P6-1 | Intake questionnaire → placeholder values with completeness meter (builds on existing placeholder maps) | unknowns stay visibly blank |
| P6-2 | AI drafts client-specific blocks (context tables, risk text, frequencies) only for placeholders flagged `ai_ok`; always suggestions | reviewer sees diff vs master |
| P6-3 | Extend beyond the 4 masters: document register with one code scheme (resolve L-14); Statement of Applicability generator from the control list with justification suggestions | register feeds checklist expected-evidence |
| P6-4 | Legal/regulatory context options per country (e.g. SG, TH) as data, not code | selectable, cited |

## Phase 7 — Hardening & rollout (2–3 weeks)

| ID | Task |
|----|------|
| P7-1 | Password-change flow, session policy, MFA/SSO decision |
| P7-2 | Encryption at rest, tested backup/restore, retention + "close engagement" secure purge |
| P7-3 | Internal pen-test + dependency audit of the app itself |
| P7-4 | IT/security approval pack: data-flow diagram, risk assessment, model provenance/licences, AI limitations statement |
| P7-5 | Hosted deployment on a company host (TLS, firewall, monitoring) with optional shared inference host on the LAN |
| P7-6 | Training, feedback loop, metrics (minutes saved per document type, edit-distance of AI drafts, lint findings per project) |

## Sequencing logic and things to avoid

- Build in this order because later phases depend on earlier data: local document indexing/retrieval (P1-8/P1-9) before Qwen RAG synthesis and before the dossier begins consuming source facts; Project Dossier (P2) before auto-fill (P4–P6); findings table (P5-5) before any audit output; eval harness before prompt tuning.
- Do not start with fine-tuning, agents or tool-calling; do not let the model do arithmetic/dates; do not auto-issue documents; do not enable remote access on a personal machine; do not test with real client data; do not add dependencies that need network at runtime.
- Keep each phase shippable: after P3 the team already gets value (SOW → Manload on a local model).
