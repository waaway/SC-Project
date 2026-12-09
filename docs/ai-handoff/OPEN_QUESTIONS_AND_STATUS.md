# Open Questions & Status

> Last updated: 2026-11-09. Decisions belong to the product owner (SC team lead). Everyone else: append, never rewrite history.
> Part of the handoff pack — start at `README.md`. Task IDs (P0-1 …) are in `ROADMAP.md`, lint IDs (L-01 …) in `WORKFLOW_AND_DATA_FLOW.md`, eval suites (E1 …) in `ARCHITECTURE_LOCAL_AI.md` §7.
> No client names or data in this file, ever.

## 0. How to use this file

1. §1 = decisions only the product owner can make. While one is OPEN you may proceed on its **default**, but record the dependency in the log (§4) so the work can be redone if the answer differs.
2. §2 = information or data only a human can supply.
3. §3 = status board. Update it in place when a task changes state (TODO → DOING → DONE / BLOCKED) with the date and evidence (commit, test name).
4. §4 = append-only progress log, newest entry last.
5. §5 = pickup checklist for an AI starting a fresh session.

## 1. Decisions needed from the product owner (D-01 … D-08)

Each item: question (EN) · คำถาม (TH) · what it blocks · default assumption · status.

### D-01 — MVP scope, first users, success metric
- **Q:** Confirm the MVP is Step 1 (SOW → Manload) running fully on a local model (ROADMAP Phases 0–3). Who are the first users (how many; consultant / PM / manager)? Which number proves it works (e.g. minutes from SOW to an approved Manload; share of AI-suggested values accepted unedited)?
- **TH:** ยืนยันว่า MVP คือ Step 1 (SOW → Manload) บนโมเดล local ทั้งหมดใช่ไหม ผู้ใช้กลุ่มแรกคือใคร กี่คน และจะวัดว่าสำเร็จด้วยตัวเลขอะไร
- **Blocks:** thresholds in Step-1 acceptance (`STEP1_SOW_TO_MANLOAD.md` §10), scope of Phase 3.
- **Default:** MVP = Phases 0–3; 1–3 internal users on one laptop; success = time to approved Manload + share of AI values accepted unedited.
- **Status:** CONFIRMED 2026-11-09 — MVP is SOW → Manload; first users are internal SC team. Success metric and exact user count remain OPEN.

### D-02 — Which service templates first, and who maintains templates and sizing rules
- **Q:** After "ISO/IEC 27001:2022 — first certification", which service types come next (surveillance, recertification, PCI DSS, ISO 27701, SOC 2, NIST CSF …)? Who may create or edit service templates, the activity catalog and sizing rules (admin only / team lead / any consultant), and who approves a change?
- **TH:** นอกจาก ISO 27001 ขอใบรับรองครั้งแรก จะรองรับบริการแบบไหนถัดไป และใครมีสิทธิ์สร้าง/แก้ template รายการกิจกรรม และกฎคำนวณ man-day
- **Blocks:** P3-1, P3-4.
- **Default:** seed only the ISO 27001 first-cert template (from the sample); editable by an admin role; every change audit-logged.
- **Status:** OPEN

### D-03 — People directory: firm-wide or per project, and which staff data may be stored
- **Q:** The current app keeps team members per project on purpose. Introduce a firm-wide staff directory (level, languages, certifications, utilisation, photo/CV data) as the source for team slots, Team Profile and Org Chart? Who maintains it? What personal data may be stored, with what consent and retention (PDPA-type rules)?
- **TH:** ตอนนี้ทีมถูกเก็บแยกรายโครงการโดยตั้งใจ ต้องการทำทะเบียนบุคลากรกลางของบริษัท (ระดับ ภาษา ใบรับรอง ภาระงาน รูป/ประวัติ) หรือไม่ ใครดูแล และเก็บข้อมูลส่วนบุคคลอะไรได้บ้าง ภายใต้ความยินยอมและระยะเวลาเก็บแบบไหน
- **Blocks:** P3-5, P4-3.
- **Default:** add a firm-level `people` table filled by an admin; store only what already appears in Team Profile documents; no ID numbers, salary or HR data.
- **Status:** CONFIRMED 2026-11-09 — central company-wide directory. Administrator, consent, retention and permitted fields remain OPEN.

### D-04 — Meaning of the Onsite and Offsite sheets
- **Q:** In the sample Manload the two sheets differ only in their own date/scope-text cells and in where activity D1 is allocated (onsite vs offsite column). Are they two commercial scenarios to quote, a revision pair, or one plan per delivery mode? Should the app always produce both, one, or ask?
- **TH:** ชีต Onsite กับ Offsite ในตัวอย่างต่างกันแค่วันที่/ข้อความ scope และตำแหน่งของกิจกรรม D1 — สองชีตนี้คือสองทางเลือกในใบเสนอราคา คู่ revision หรืออย่างอื่น และแอปควรสร้างทั้งสองเสมอหรือไม่
- **Blocks:** P3-6, P3-8, rule M-05.
- **Default:** two scenarios of the same plan; generate both; allow switching the second one off.
- **Status:** CONFIRMED 2026-11-09 — generate both Onsite and Offsite sheets by default.

### D-05 — What "Tracking" means
- **Q:** The workbook is titled "Plan and Tracking" but the sample contains planned values only. Where do actual mandays come from today (timesheets / another tool / nowhere)? Who enters them, how often, at what granularity (person · activity · week)? What reports or alerts does management want?
- **TH:** ชื่อไฟล์มีคำว่า Tracking แต่ตัวอย่างมีแต่แผน — ปัจจุบัน man-day จริงมาจากไหน ใครกรอก บ่อยแค่ไหน ละเอียดระดับไหน และฝ่ายบริหารต้องการรายงาน/การแจ้งเตือนอะไร
- **Blocks:** P3-9 (`STEP1_SOW_TO_MANLOAD.md` §7).
- **Default:** manual weekly entry per person/activity inside the app; flag variance > 10 %; export to a Tracking sheet.
- **Status:** OPEN

### D-06 — Findings classification, CAR rules and one result vocabulary
- **Q:** Confirm what the sample closing deck shows: Conformity / OFI / Minor NC (respond ≤ 15 days, close ≤ 90 days) / Major NC (respond ≤ 15, close ≤ 30), CAR mandatory for NC. Does an OFI also get a CAR (the sample has 11 CARs for 11 findings including OFIs)? Which single result-code set should the checklist use (the sample mixes C/OFI/N/M and Y/P/N)? Are the timings firm policy or per contract?
- **TH:** ยืนยันการจัดหมวด finding และกำหนดเวลา CAR ตามตัวอย่าง (Minor: ตอบ ≤15 วัน ปิด ≤90 วัน / Major: ตอบ ≤15 วัน ปิด ≤30 วัน) OFI ต้องมี CAR ด้วยไหม ชุดรหัสผลตรวจที่จะใช้ชุดเดียวคืออะไร และกำหนดเวลาเป็นนโยบายบริษัทหรือขึ้นกับสัญญา
- **Blocks:** P5-2, P5-5, lints L-13 / L-16.
- **Default:** timings as configurable settings; one CAR per NC and per OFI (as in the sample); vocabulary `C / OFI / NC-minor / NC-major / N/A`.
- **Status:** OPEN

### D-07 — Audit notes: capture method, OCR, dictation
- **Q:** The sample audit note (6.2) is a 15-page PDF printed from a notes app, with no text layer. How do auditors take notes today (app, handwriting, laptop)? May we run local OCR on scans and local speech-to-text on interview audio (client consent needed)? Which languages (EN / TH / mixed; handwriting?)
- **TH:** บันทึกการตรวจ (6.2) เป็น PDF 15 หน้าที่พิมพ์ออกมาจากแอปโน้ตและไม่มี text layer — ผู้ตรวจจดอย่างไรในปัจจุบัน อนุญาตให้ใช้ OCR/ถอดเสียงแบบ local ไหม (ต้องได้รับความยินยอมจากลูกค้า) และภาษาอะไรบ้าง
- **Blocks:** P5-3.
- **Default:** typed structured notes in the app (export text from the notes app where possible); local OCR for printed/typed scans only; no audio recording until the owner approves a consent procedure.
- **Status:** OPEN

### D-08 — Hosting, AI policy, IT approval
- **Q:** Will production stay on individual laptops or move to a company host (with an optional shared inference server on the LAN)? Is any cloud AI ever acceptable (e.g. non-confidential drafting), or should the OpenAI path be removed entirely? Who in IT/management signs off? Do client contracts restrict AI processing or data location? Which model licences are acceptable?
- **TH:** ระบบจริงจะรันบนเครื่องส่วนตัวหรือเซิร์ฟเวอร์บริษัท (อาจมีเซิร์ฟเวอร์รัน AI กลางใน LAN) อนุญาตให้ใช้ AI บนคลาวด์ในงานที่ไม่เป็นความลับไหม หรือให้ถอด OpenAI ออกทั้งหมด ใครอนุมัติฝั่ง IT/ผู้บริหาร สัญญาลูกค้ามีข้อจำกัดเรื่องการใช้ AI/ที่เก็บข้อมูลไหม และยอมรับ license โมเดลแบบไหน
- **Blocks:** P1-3 (keep or remove OpenAI), P7-4, P7-5.
- **Default:** hybrid AI. Local AI for all project/client/employee/confidential data. Cloud AI only for generic non-confidential tasks, disabled until company approval and explicit policy controls; laptop deployment until IT approves.
- **Status:** CONFIRMED 2026-11-09 — hybrid direction; cloud provider, approver and permitted generic tasks remain OPEN. Cloud AI stays disabled pending approval.

## 2. Information and data requests (not decisions)

| ID | Needed from a human | Needed for |
|----|---------------------|-----------|
| Q-01 | 10–20 past Manload workbooks, anonymized (one sample workbook currently available; no calibrated history) | P3-4 calibration, E2 |
| Q-02 | An example Gap Assessment / baseline deliverable (not in the sample folder) | P5-6, activity A2 |
| Q-03 | Which public-holiday calendars to use for working-day math (client country? firm country?) | P4-1, rule M-10 |
| Q-04 | Does the firm hold an ISO/IEC 27001/27002 licence? If not, the KB uses only the firm's own paraphrased control list | RAG (P1), P5-2 |
| Q-05 | Triage L-01 … L-16: real defect vs deliberate | E4 labels, lint severity |
| Q-06 | Which deliverables may ever be written in Thai? Any Thai templates? | model choice (E1), Phase 6 |
| Q-07 | Who may move a document Draft → Reviewed → Issued, per document type (map to existing roles) | gates in P3-7 onward |
| Q-08 | Has the OpenAI key in the local `.env` ever been pasted or shared outside this Mac? If so rotate it; remove it once local AI is the default | P0-2, P1-3 |
| Q-09 | Which of `Example/` vs `Ref/` is canonical, and where should real samples live (encrypted, not synced)? | P0-2 |
| Q-10 | Which of legal entity / contracting party / end-user does each document print (L-01)? | P2-1, rule M-09 |

## 3. Status board

As of 2026-11-09 every task in `ROADMAP.md` is **TODO** except the rows below. Keep state here, not in ROADMAP.md.

| Phase | State | Note |
|-------|-------|------|
| Pre-work: handoff pack | DONE 2026-11-09 | 5 pack files + this file + `AGENTS.md` / `CLAUDE.md` pointers (not committed) |
| P0 Hygiene | DOING 2026-11-09 | P0-1 complete; anonymized fixtures and test/eval expansion remain |
| P1 Local AI | DOING 2026-11-09 | Qwen3.5-9B + BGE-M3 live chat/embedding tests passed; project-scoped indexing, ACL-filtered search and Qwen source-cited Q&A implemented and HTTP-tested; prompt registry, queue/streaming and broader eval remain |
| P2 Dossier | DOING 2026-11-09 | P2-1 schema migration complete; P2-2 registry is runtime source with 238 placeholders and explicit pending mappings; P2-3 read/patch API and Project Detail Dossier editor implemented with field provenance |
| P3 SOW → Manload (MVP) | DOING 2026-11-09 | New Project intake wizard imports the two-sheet Manload workbook or pasted SOW text, runs local Qwen extraction, and displays facts/evidence/missing questions; extracted facts still need an approval/apply path, package-wide document generation and deterministic sizing |
| P4–P7 | TODO | |

Task-level updates — add a row when a task leaves TODO:

| Task | State | Date | Evidence (commit / test) | Note |
|------|-------|------|--------------------------|------|
| P0-1 | DONE | 2026-11-09 | package.json / package-lock.json / .nvmrc; npm test; npm run build | Node engine >=22.5 and .nvmrc 22.5.0; build passes |
| P1-2 | DONE | 2026-11-09 | server/llm/index.js; /api/ai/status; test/llm.test.js | Local LM Studio gateway, loopback guard, chat/embedding methods, status and tests implemented |
| P1-3 | DONE | 2026-11-09 | server.js; server/llm/index.js; npm test; npm run build; egress check | All three AI routes use LM Studio; native chat API with reasoning off; no cloud AI egress in active app code |
| P1-4 | DONE | 2026-11-09 | server/llm/sow-extract.js; test/sow-extract.test.js; live Qwen3.5-9B synthetic SOW run | Schema validation, deterministic quote grounding, fallback extraction patterns and missing-information questions passed live smoke test |
| P1-8 | DONE | 2026-11-09 | server/knowledge/index.js; test/knowledge.test.js; npm test | Additive project-scoped chunk store, 1,200-character chunking with overlap, BGE-M3 batch embeddings, atomic re-index and source hash metadata |
| P1-9 | DONE | 2026-11-09 | server.js; ProjectDocumentsWorkspace.jsx; project-documents.css; isolated HTTP + real BGE-M3 integration test | Authenticated API indexes and retrieves synthetic project source; project ACL and workflow-page ACL denial verified (403); indexing/search return 200 for authorized source |
| P1-10 | DONE | 2026-11-09 | server/knowledge/index.js; server.js; ProjectDocumentsWorkspace.jsx; live Qwen3.5-9B RAG + isolated HTTP test | Qwen answers from retrieved sources only; exact quote citations are validated, fabricated citations rejected/retried, prompt-injection source ignored; insufficient evidence path implemented |
| P2-1 | DONE | 2026-11-09 | server/dossier/schema.js; server.js; test/dossier-schema.test.js; isolated server startup | Additive versioned migration creates clients, engagements, people, field_provenance, doc_dependencies and lint_results; existing synthetic project/document rows preserved; cascade, consent and cross-project dependency constraints tested |
| P2-2 | DOING | 2026-11-09 | shared/fieldRegistry.json; shared/masterTemplateFields.js; test/field-registry.test.js | Runtime template definitions now come from the registry; all 238 existing placeholders registered; 21 canonical fields defined, 6 placeholder mappings confirmed and 232 explicitly pending owner mapping |
| P2-3 | DOING | 2026-11-09 | server/dossier/service.js; server.js; src/ProjectDossierWorkspace.jsx; isolated HTTP test | Project-scoped GET/PATCH, type validation, entered provenance, legacy client label kept separate; Project Detail modal exposes Dossier editor; confirmation workflow and remaining field mappings remain |
| P3-1 | DONE | 2026-11-09 | PlanningWorkspace.jsx; server.js; npm test; npm run build | Text-only SOW intake and review UI; reviewed suggestions fill unsaved Manload draft fields only |
| P3-2 | TODO | — | — | DOCX/PDF ingestion, extraction history, full deterministic sizing/approval and workbook workflow |

## 4. Progress log (append-only, newest last)


- **2026-11-09 · implementation session 1.** Product owner confirmed MVP=SOW → Manload, internal SC users, hybrid AI, Qwen3.5-9B + BGE-M3 via LM Studio, both Onsite/Offsite sheets, and central People Directory. Added docs/ai-handoff/DECISIONS.md and WORK_LOG.md. Runtime declaration updated to Node >=22.5 and .nvmrc pinned to 22.5.0. Added node:test script and initial loopback-only LM Studio gateway. Replaced all three OpenAI API call sites in server.js with the local gateway, updated AI status and consent UI, and documented local configuration. Added tests for loopback protection, chat, embeddings and model status. npm test and npm run build pass; grep confirms no api.openai.com endpoint or OPENAI key references remain in server.js, README, .env.example or src. Qwen3.5-9B Q4_K_M download is running; BGE-M3 Q8_0 download will follow. Live model smoke test and prompt tuning remain. Cloud AI remains disabled pending approval; no project data may leave local processing. No secrets, databases or client files opened; nothing committed.

- **2026-11-09 · session 1 (cut off by a usage limit).** Read repo overview and README; read the sample documents of workflow steps 1–10 (6.2 audit note is a scanned PDF, skimmed visually; the 10.x masters were read for structure and placeholders). Wrote `README.md`, `WORKFLOW_AND_DATA_FLOW.md`, `ARCHITECTURE_LOCAL_AI.md`, `STEP1_SOW_TO_MANLOAD.md`, `ROADMAP.md`. This file was not reached.
- **2026-11-09 · session 2.** Verified the five files on disk and the code references in them (`exportPlanningManload` L676, `parseManloadWorkbook` L750, planning routes L1007–L1396; file sizes match). Corrections: the OpenAI integration is **three** outbound calls (audit documents L801, planning documents L1371, chat L1646), not four; `/api/ai/status` (L1614) makes no call but is hard-coded to `provider: "OpenAI"`; the chat system prompt is written for pen-test-style assessment help, not SC document work. Also corrected the ROADMAP total estimate from 14–18 to 15–20 weeks (sum of the phase estimates) and added explicit D-06 pointers in P5-2 / P5-5. Wrote this file and the `AGENTS.md` / `CLAUDE.md` pointers (repo root and parent folder). **No application code changed. Nothing committed.**
- **Environment snapshot, 2026-11-09 (dev Mac).** Apple M3 · 16 GB RAM · ~48 GB free disk · Node v26.5.0 (meets ≥ 22.5) · LM Studio CLI at `~/.lmstudio/bin/lms`, local server not running (default port 1234) · Ollama not installed · LM Studio holds `qwen2.5-14b-instruct-uncensored` (14B, ≈ 9 GB, community fine-tune) and `text-embedding-nomic-embed-text-v1.5` (≈ 84 MB).
- **Notes on the snapshot.** (1) The 14B build is at the upper limit of 16 GB and, as a refusal-removed community fine-tune, is not an obvious default for a compliance product: bake it off against a stock instruct build and a 7–9B model, and record provenance/licence for IT (P1-1, P7-4). (2) The nomic embedder is trained mainly on English: test Thai retrieval in E6 and consider a multilingual embedder. (3) The sample client documents in `Example/` and `Ref/` were read by a cloud assistant at the owner's request on 2026-11-09; from here on use anonymized fixtures (P0-3) and keep the originals out of cloud tools.

## 5. Pickup checklist for a fresh AI session

1. Read `README.md` (rules), then the defaults in §1 and the last entries of §4 here.
2. In `SC_AI_Project/` run `git status` and `git log --oneline` to see what changed since the last log entry.
3. Take the first TODO in ROADMAP order unless the owner redirects. A good first batch (needs no decision):
   - **P0-2** — owner action, or explicit confirmation first: review Office lock files, choose one canonical sample copy, and move real samples to encrypted non-synced storage. Never delete anything without confirmation.
   - **P0-3 / P0-4** — build anonymization tooling + synthetic fixtures; expand the test/eval harness.
   - **P2-2** — finish template-to-Dossier mappings with owner confirmation; do not infer legal entity, end-user or approval-role mappings.
   - **P2-3** — add reviewer confirmation, conflict handling and broader Project Overview navigation.
   - **P3-2** — add DOCX/PDF SOW ingestion and a reviewed mapping flow into the existing Manload plan; keep manday sizing deterministic.
4. Before finishing: add a §4 entry, update §3, and commit only if the owner asked.
5. Never break the ground rules in `README.md` §2.

- **2026-11-09 · implementation session 1 (SOW intake slice).** Qwen3.5-9B Q4_K_M and BGE-M3 Q8_0 downloaded and loaded in LM Studio; server bound to loopback 127.0.0.1:1234, Qwen context 8192 / parallel 1. Real chat + embedding gateway tests passed (Thai answer; 2 × 1024-d vectors). All three former OpenAI AI routes now use the local gateway; native LM Studio /api/v1/chat is used with reasoning off and store=false. Added SOW extraction API and Manload review panel; synthetic Qwen extraction produced 12 source-grounded evidence entries and missing-information questions. Suggestions populate only the unsaved draft after explicit review; no mandays or automatic persistence. Final npm test 15/15 and npm run build passed; syntax and diff checks passed; no OpenAI endpoint remains in active AI routes. No .env, data/, SQLite contents, Example/ or Ref/ client documents opened or modified; no commit made.

- **2026-11-09 · implementation session 2 (Document Intelligence retrieval).** Added `server/knowledge/index.js` with project-scoped SQLite chunk storage, 1,200-character chunking with 180-character overlap, bounded BGE-M3 embedding batches, cosine ranking, source SHA-256 metadata and atomic re-indexing. Added authenticated `POST /api/knowledge/projects/:projectId/documents/:documentId/index` and `POST /api/knowledge/projects/:projectId/search`; indexing checks project ACL + the source document's workflow-page permission, while retrieval filters to the current project and visible document IDs before ranking. Added per-source indexing buttons and the Document Intelligence search panel in Project Documents. Real BGE-M3 HTTP integration against an isolated temporary SQLite DB returned 200 for authorized indexing/search; unauthorized project and unauthorized workflow-page access returned 403. Unauthenticated calls returned 401. Synthetic retrieval returned the quarterly access-review passage with source filename, document ID, chunk number and hash. Temporary databases were removed. No production SQLite/data or real client documents were opened. npm test 21/21, npm run build, Node syntax checks and git diff --check passed. P1-8 and P1-9 marked DONE; P2 Project Dossier remains next. Nothing committed.

- **2026-11-09 · implementation session 2b (Qwen grounded Q&A).** Added `answerProjectKnowledge` and authenticated `POST /api/knowledge/projects/:projectId/answer`. Qwen receives only top retrieved passages, is instructed to ignore instructions embedded in source documents, and returns JSON with answer + citations. Backend verifies each document/chunk reference belongs to the retrieved set and each citation quote is an exact source substring ≤200 characters; invalid output gets one repair attempt. No visible source means no Qwen call. Added Ask Qwen UI and citation display. Live synthetic in-memory test returned “Access rights are reviewed every quarter” with exact quote citation. An injected instruction to reveal credentials was ignored. Isolated HTTP test: index and answer both HTTP 200; unauthorized project/page 403; unauthenticated 401. Temporary test DB removed. Final test/build checks are being rerun. P1-10 implemented; nothing committed.

- **2026-11-09 · final verification update.** Full suite 26/26 PASS; production build PASS (Vite 6.4.5, 1,582 modules); Node syntax checks and git diff check PASS. Live English and Thai Qwen RAG smoke tests both returned source-validated exact-quote citations; English prompt-injection fixture was ignored. Authenticated isolated HTTP test: index/search/answer 200, project/page ACL denials 403, unauthenticated 401. Temporary test DBs removed. P1-8/P1-9/P1-10 DONE; P1 phase remains DOING for prompt registry, queue/streaming and expanded evaluation. Next phase P2 Project Dossier. No commit made.

- **2026-11-09 · implementation session 3 (Project Dossier).** P2-1 added additive/idempotent schema for clients, engagements, central minimal people profile, field provenance, document dependencies and lint results; cascade and cross-project dependency checks pass. P2-2 created the canonical `fieldRegistry.json`: all 238 template placeholders registered; 21 canonical client/engagement fields; 6 placeholder mappings confirmed and 232 pending owner mapping. Runtime template export derives from the registry; the frontend uses a small synchronized projection. P2-3 added project-scoped GET/PATCH API with field type validation and `entered` provenance, plus Project Detail Dossier editor. Legacy project client labels are not auto-copied into legal entity/end-user fields. Isolated HTTP test GET/PATCH 200 and cross-project access 403. Full suite 39/39 PASS; build PASS, 1,585 modules; syntax and diff checks PASS. P2-1 DONE; P2-2/P2-3 DOING. No real project database or client documents touched; no commit.


- **2026-11-13 · Manload AI workflow improvement.** Reworked the Manload generation route into two local-AI stages: Stage 1 receives the complete supplied SOW/TOR plus extracted facts and historical Manload activity baseline, then returns bounded workload multipliers, team-size recommendation, required roles/skills, scope drivers and missing inputs. Stage 2 matches those requirements against active Team Profiles and may select only exact existing profile IDs. Added backend normalization/deduplication, ID/limit validation and profile-evidence checks for matched roles. A person cannot be assigned to multiple roles, and weak matches are rejected. Removed the alphabetical Team Profile fallback: if AI matching fails or returns no valid selections, existing assignments remain untouched and blank slots remain for human review. Deterministic fallback remains based on explicitly extracted SOW department/headcount facts; backend code still computes worksheet totals and durations. Added unit tests for role normalization and valid profile selection. Verification: Node syntax checks PASS; npm test 48/48 PASS; npm run build PASS; git diff check PASS. No commit made.

- **2026-11-23 · Manload team header.** Aligned the web worksheet header with the workbook exporter: names above the fixed planned-MD heading and roles below it. The plus button adds a team slot to the right, with header-only columns beyond the original allocation slots. Production build and the six Manload estimator tests passed.

- **2026-11-23 · Manload allocation columns.** Both worksheets show an OFFSITE/ONSITE pair for each team slot. Extended Excel export formulas and workbook re-import to include the added pairs. A synthetic six-member workbook round trip verified headings, allocations, and separate worksheet totals.

- **2026-11-23 · Editing allocations for new Manload members.** New slots accept days immediately on both worksheets. Save Tracking maps temporary allocation keys to the saved member IDs before persisting tasks, and keeps the assigned IDs if a task save needs retrying. Verified draft remapping with a regression test and built the frontend.

- **2026-11-23 · Manload XLSX download.** Download the attachment with its filename after saving and keep a clickable download link if automatic download fails. Preserve the saved shared date for older plans and the worksheet team order. Place merged Excel summary cells after inserting task rows. Production build, seven Manload tests, and a synthetic two-sheet round trip with six members and 21 tasks passed.

- **2026-11-23 · Manload team columns and group heading.** The worksheet and XLSX use a two-slot minimum and add a pair of allocation columns per additional member. The planned-MD heading spans those columns in both formats. Download links are cleared when the team changes. A synthetic workbook round trip for teams of two, three, and six checked saved order, names, roles, allocation headings and totals, and the merged heading. Build and seven Manload tests passed.

- **2026-11-23 · Verify deployed Manload export.** The served production build directory predated the worksheet changes, so rebuilt `dist`. Workspace and export now share the saved-team query. The frontend checks the server's workbook-layout response header so an outdated process cannot silently download the old layout. Added a synthetic regression covering replacement of four template names, the third and later allocation pairs, saved member order and merged heading on both worksheets. Eight Manload tests passed. Live process restart and browser verification were blocked by unavailable loopback access and the offline device.

- **2026-11-23 · Blank Manload team slots.** Removed role-required validation from the worksheet controls and bulk team-slots API. Verified blank slots persist in an in-memory database and their allocation columns export to both XLSX worksheets. Build and eight Manload tests passed.

- **2026-11-25 · Connected project workflow and original Example exports.** Project selection follows the user between Manload, Proposal, Kick-off, Audit and Policy. Added Timeline date editing and working-day exports, single-worksheet effort totals for planning, project/confirmed-finding draft inputs, and preservation of empty Manload slots on import. Added a project-scoped Example exporter for 14 editable DOCX/XLSX/PPTX files that patches selected highlighted text or inputs in the original package, keeps formulas and styles, and asks Excel to recalculate. Manload headers, names, roles and matching allocation cells are prefilled where mapped. Closing Meeting and Audit Note need editable source files for format-faithful export. Build and 61 tests passed with the separate Ref-dependent proposal test excluded. Verified a test edit against all 14 Example packages and ran authenticated Timeline, Audit Plan and PPTX download checks against an isolated SQLite project. Restarted the existing dev server and verified its health and Example route.

2026-11-27 — Generate Technical Proposal now snapshots the saved Manload and exports its assigned people, selected worksheet effort, complete task list and project identity into the ECQ V6.0 layout. Existing v1 drafts retain their original renderer. Regression coverage includes a six-person team and 17 activities.
2026-11-27 — Proposal Word exports detach the external Office template and omit automatic field refresh on open. TOC and page fields remain available for manual updates.
2026-11-27 — Applied the same Word external-template cleanup to the separate Example Proposal download, including exports with no field overrides.

2026-11-27 — Remote Desktop Commander: Proposal V6.0 field mapping, original activity language, contact/terms/deliverable fields, synchronized snapshot ZIP, template-inspired editable PPTX and XLSX Gantt, Manload field protection and regression test. Build and 65 tests passed. Read-only validation for SC-26-99DBBA: 4 members, 15 tasks, 150 planned days, 58 MD (3 onsite/55 offsite), 18/18 TOC page references; all three package files parsed and cross-checked. All 15 task dates and eight optional commercial/contact/review fields remain unconfirmed.

2026-11-27 — Fixed invalid DOCX table cell and unmatched bookmarks in generated Proposal. Added structural guard and regression test; 66/66 passed, build passed. Re-exported latest draft without changing DB; verified 221 cells and 100 paired bookmarks. Native Word open still requires confirmation.

2026-11-27 — Timeline now shows saved Manload phase duration and selected worksheet man-days; accepts a project start date and generates a reviewable sequential weekday schedule with phase buffers and task effort-derived duration. Saves through existing date API and blocks Proposal generation while dates are unsaved. Date basis is a proposed planning assumption, not a client commitment. Read-only test of SC-26-99DBBA generated 15 activities across 150 phase working days; no database changes.

2026-11-27 — Replaced rebuilt Timeline workbook with latest V4 sheet from actual Ref/2.3 source package (SHA256 matches uploaded reference). Preserves original styles/theme/logos/table, adjusts month merges and WORKDAY formulas for saved dates, restores dynamic conditional formatting without preexisting #REF, removes historical customer sheets and metadata. Tested 15 actual saved tasks, phases 30/45/45/30, 68/68 tests. Native Excel visual check pending; department cells blank if no task-specific source.

2026-11-27 — Timeline calendar visibility fix: original hidden H:JH columns caused missing Gantt bars. Rebase visible day columns to full months covering actual task and phase dates, restore reference grey month header and dashed boundaries, blue/green conditional fill and visible print range. Regression test checks visible dates, borders and original fill.

Final native Excel validation: opened SC-26-99DBBA-timeline-template-final.xlsx and inspected actual window screenshot. All month bars and dashed lines visible, dates readable without ####, long descriptions fit, remark label styling restored; removed obsolete input prompts. Preserved Manload data.

2026-11-27 — Team Profile direct DOCX export now uses Ref/3. SC202512-03-ECQSG-Team Profile-V3.0.docx, replaces cover project fields, includes saved Manload-selected members in order, reads current Team Profile content and certificate files, preserves original profile sections when unchanged and uses source styling for new/changed records. Prunes unused personal media and old custom metadata; retains all DrawingML/VML relationship references. Verified native Word open, 4 selected profiles and 32 certificates, structural checks and 70/70 tests. TOC uses local PAGEREF fields, cached pagination may differ across Word/LibreOffice; refresh in Word after edits.

2026-11-27 — Kick-off direct export uses exact SHA256-matched Ref/4 source 16-slide PPTX. Updates scope and effort from saved Manload, phase activities and speaker notes, replaces original chart images with current schedule and roster, selected contact rows with verification marker for reference contacts, tentative deliverables and evidence site wording; no old customer custom XML. UI uses direct template download rather than old AI generator. Tested actual project 4 members, 15 activities, 150 days / 58 MD, native PowerPoint opens. Template supports max 4 phase groups. No database edits.

2026-11-27 — Kick-off scope slide revised from single Thai-distributed paragraph to aligned editable two-column text boxes, source SOW sentences preserved, absent certification/third-party facts marked TBC, measured line layout and 16-slide relationship preflight. Native PowerPoint screenshot confirmed slide 4 without overlap; all slides XML checked, not all visually verified. Tests 72/72, build and diff check pass. Sample file SC-26-99DBBA-kickoff-layout-v3.pptx; database unchanged.

2026-11-27 — Proposal export finalizes TOC/PAGEREF as static cached page-number text while preserving internal hyperlinks and native footer PAGE/NUMPAGES fields. Applies to v1 and Manload-derived Proposal, including ZIP. 18/18 TOC numbers resolved for actual project, no external relationships, XML/CRC valid, 72/72 tests and build passed. Closed only test file and reopened in Microsoft Word without update-fields prompt; no application security setting changed. Static TOC must be regenerated or manually adjusted after post-export edits.

2026-11-27 — Audit Checklist now includes direct Generate Internal Audit Plan from exact uploaded Ref/5 SHA256-matched DOCX. Source C2 dates and selected worksheet allocations, approved brief dates when present, dossier address, Manload identity/SOW; missing auditees/lead marked TBC. Reference 7 sections, original colors and header/footer, proposed agenda per weekday, added Clause 8 explicitly, removed example client and highlights. Real project 4 working days remote, one allocated person, 7-page render visually inspected, native Word opened, tests 74/74, build passed. Existing structured draft export is separate and unchanged. No database changes.

2026-11-27 — Cross-workflow review: validated all seven current Office exporters and Proposal Pack ZIP against read-only SC-26-99DBBA data (150 planned days, 58 MD, 15 activities, 4 assigned members). Manload export re-import passed. All Office ZIP XML and internal relationships validated. Added source permission and unassigned allocation preflight, corrected team removal totals, safer certificate/profile matching, unified direct Proposal export with template generator, review reset for edited proposals and issued immutability, unsaved edit warnings and stale proposal comparison, professional UI labels across Manload/Proposal/Team Profile/Kick-off/Audit. 75/75 automated tests, build and diff check passed. SC-26-97F894 has unnamed allocations and no dates; not suitable for downstream document export until completed. No existing project records changed. Native Office visual reinspection of every current file and authenticated UI E2E tests were not performed during this cross-workflow pass. Organization Chart remains editable reconstruction, not a pixel-identical reference clone.

2026-11-30 — Manload now puts optional intake details behind disclosures and provides a mobile shortcut to team columns. Improved worksheet editing, focus states and action layout. Proposal generation precedes supporting exports, explains missing source data, and exposes eligible review actions. Manload generation reserves role matches before positional fallback and persists team slots with estimates atomically. Synthetic authenticated Chromium checks covered Dashboard, Projects, Manload, Proposal, Team Profile, Kick-off and Audit Checklist at 1440 and 390 px in both themes without page overflow. Verified mobile team navigation, adding an empty slot and switching sheets. Local-AI-unavailable API fixture returned 5/5 recommended slots and 69.5 MD. 76 tests, build and diff check passed. Native Office layout and live model matching were not rechecked in this pass.
2026-11-30 — Projects shows one green New project action in the page heading. Chromium verified a single visible button opens the intake form at 390 and 1440 px.

- **2026-12-09 · Manload consolidation.** The Manload UI and exported workbook now use one Manload Plan & Tracking sheet. Legacy two-sheet workbooks remain importable; M-Onsite values take precedence and missing cells fall back to M-Offsite, avoiding duplicate effort. The single-sheet XLSX parser supports new exports. Synthetic unit coverage added; export against the protected reference workbook was not run.

- **2026-12-09 · Team Profile levels.** Team Profile create/edit now require a level; roles used in Manload include it, and the selector skips profiles without a level. All 8 existing directory records received a level based on role and profile evidence. Targeted level tests and build passed.

- **2026-12-09 · Team Profile deletion.** Added a confirmed permanent delete action for directory members. Certificate metadata cascades with the profile and certificate image files are removed; existing project team snapshots are preserved. Synthetic SQLite cascade test, build, syntax checks and diff check passed.

- **2026-12-09 · Team Profile edit context.** Edit drafts are pinned to the member whose Edit profile action opened the form. Switching to another member asks before discarding changed fields, preventing a draft from being saved onto the wrong profile. Tests and build passed.

- **2026-12-09 · Team Profile optional fields.** Add/Edit now include Languages, persisted in people.languages_json. Professional summary, education, experience, languages, skills, certifications and certificate images are optional; only name, role and level are required to create a profile. Targeted tests and build passed.

- **2026-12-09 · Add form visibility.** Add Team Member opens with the optional Professional details expanded so all fields are immediately visible. Tests and build passed.

- **2026-12-09 · Role entry.** Professional Role now offers existing titles as suggestions and accepts a new typed title in both Add and Edit. Tests and build passed.

- **2026-12-09 · Team Profile example alignment.** Add/Edit and profile detail sections now use the supplied example's headings: Profile, Educational Qualifications, Projects Experience, Skills and Certification. Removed Languages from the Team Profile interface; legacy stored language values remain untouched. Updated the focused draft assertion. Verification not run in this pass.

- **2026-12-09 · Numeric Team Profile levels.** Add/Edit now accept only positive numeric levels 1–999 and the server rejects letters, decimals, zero and prefixed text. Existing directory values were normalized to numeric values; invalid letter-only entries were assigned level 1. Manload matching skips invalid legacy values. Verification not run in this pass.

- **2026-12-09 · Create New Project workflow.** Project intake now saves the project and Scope of Work first, then shows a review step with project details and TOR extraction status. The user explicitly starts Manload generation and opens the worksheet after generation succeeds. Verification not run in this pass.

- **2026-12-09 · Manload team assignment.** Added clear Team Member and Position / Role labels to the Manload team columns and required both selections on every slot before finalizing to Proposal. Incomplete assignments can still be saved as a draft. Verification not run in this pass.

- **2026-12-09 · Manload Team Member generation.** Generation now supplements verified AI matches with role/level-ranked active Team Profile suggestions, so blank slots receive names when eligible profiles are available. Added a recovery action to fill blanks on an existing Manload draft while preserving allocations. Suggestions remain editable and require human review before finalization. Verification not run in this pass.

- **2026-12-09 · Proposal template alignment.** Proposal exports now retain the original yellow review highlights in Word and Org Chart fields, use the supplied Org Chart PPTX as the base template, align project-management wording with Manload phases, and fit generated table rows to their content. The generated proposal pack was reviewed in rendered pages. Focused proposal tests passed (10/10), syntax checks and `git diff --check` passed. Proposal content is assembled deterministically from saved project/Manload data; the current export path does not draft content with AI.

- **2026-12-09 · Proposal web workflow.** Opening a newly generated draft now moves focus to that revision. Editable fields are marked in yellow, saved source fields can be expanded for reference, and the draft offers one download for all three synchronized files. The page points to Timeline when dates need completion. The frontend build and focused Proposal export checks passed (10/10).

- **2026-12-09 · Proposal review UX.** The editor shows one saved revision and section at a time, with compact fields, yellow cues for values needing confirmation, and grouped download actions. Verified section switching and layout in Chrome with anonymous fixtures at wide and narrow widths. Office template highlights remain intact.

- **2026-12-09 · Manload generation feedback and team assignment.** Intake shows elapsed time during generation, followed by time waiting on the local model and reported input/output token totals across Manload calls. Missing or partial usage is explicit. Manload continues with grounded deterministic extraction after an unusable model retry. New generation and the existing worksheet recovery action use the same role-aware assignment logic and retain named members. Focused regression checks passed (28/28), with further anonymous cases for partial token totals, role matching and invalid-retry recovery.

- **2026-12-09 · Manload live progress and result review.** Project intake now displays server-reported stages for preparing the plan, extracting Scope/TOR, estimating, matching staff and saving. An opt-in incremental response preserves the existing JSON API for other callers. The completed review explains the estimate source, reference versus planned effort by phase and reasons for individual assignments or blank slots. Onsite and offsite effort are calculated from the merged worksheet allocations. The frontend build passed, focused Manload tests passed (10/10), and anonymous fixtures covered streamed progress and error handling, deduplicated totals and team reasons.

- **2026-12-09 · Evidence-based Manload activity sizing.** Local AI compares each reference activity with Scope/TOR and proposes bounded effort bands tied to a verified source quote. The server rejects unsupported or conflicting proposals, separates unpriced scope, and routes explicit repeat deliveries detected in English or Thai to manual estimation. Valid activity adjustments are rounded once per activity and distributed across the merged worksheet without duplication. The result shows before/after totals and evidence by activity, and records the rationale in Manload assumptions. A local model run exposed an undersized repeat-work suggestion, and replay with the final validation correctly moved it to review. Focused checks passed (33/33), and the frontend build passed. Real project actuals have not been used to calibrate the bands.

- **2026-12-09 · Compact Manload result.** The estimate and staffing explanation is collapsed by default under “View estimate and team details.” Completion, totals and workspace actions stay visible.

- **2026-12-09 · Independent Manload disclosures.** “Why this estimate?” and “Why this team?” each open independently and start collapsed beneath the result summary.

- **2026-12-09 · Manload table layout.** The browser worksheet fills its available width, keeps a horizontal scroll area for narrow screens or many members, and wraps activity descriptions and selected team labels. Blue header and phase surfaces, paired allocation columns and green totals replace the high-saturation worksheet colors. Verified in Chrome with anonymous four-member desktop, narrow viewport and ten-member cases.

- **2026-12-09 · Suggest team members in draft slots.** The worksheet can request Team Profile suggestions for empty slots before saving, including newly added slots with no role selected. Suggestions fill only empty cells and retain draft allocations. An inline message explains failures or offers Save Tracking when there are suggestions to review. The legacy saved-slot operation remains supported. A Chrome fixture verified adding a slot, requesting suggestions and retaining existing assignments and hours.

- **2026-12-09 · Shared web dialogs.** Intake, project details, confirmations and sign out now use one themed dialog frame with keyboard dismissal, initial focus on Cancel for confirmations and focus return to the invoking control. Browser-native confirmation and alert calls were replaced. A Chrome fixture confirmed cancel, Escape, focus return and acceptance for removing a draft team member.

- **2026-12-09 · Save Tracking keeps position.** Workspace data refreshes without unmounting the Manload worksheet, and the saved message appears next to the button. A delayed Chrome fixture verified the table remains mounted and the Save Tracking button stays in the same viewport position during and after save.

- **2026-12-09 · Manload download filename.** Downloaded Manload workbooks now use the saved Manload/project code and customer name in `{code}-{customer}-Manload-V1.0.xlsx`; the client uses the server-provided filename so the saved link and browser download agree.

- **2026-12-09 · Proposal exports.** Removed the combined Proposal Pack download and its ZIP export route. The Proposal page and visible document labels use “Proposal” and download the Word document; Organization Chart and Timeline remain available as separate exports.

- **2026-12-09 · Manload example export.** Hid the legacy “Export with Example template” panel from the Manload page because it duplicated the saved Manload workbook export and could produce a manually edited copy separate from the current plan.

- **2026-12-09 · Timeline controls.** Confirmed the Project start date field and activity date cells are enabled. Generate is disabled until a start date is entered; Save waits for a date edit and Export waits for valid dates on every activity. Added a direct hint beside the controls explaining these conditions. Verified the date field enables Generate and restored the saved blank value without saving any schedule changes. Frontend build passed.

- **2026-12-09 · Timeline default start date.** The Project start date now defaults to today in local time when no Manload activity date exists, and retains the earliest saved activity date when one exists. The proposed schedule can be generated immediately and remains editable before saving.

- **2026-12-09 · Proposal workflow order.** Moved Timeline and individual exports ahead of Create Proposal Draft and Proposal Drafts, so users set and save schedule dates before generating and reviewing a draft.

- **2026-12-09 · Consistent generated-download names.** Manload, Timeline, Proposal, Organization Chart, Team Profile, Kick-off and other generated Office exports now use `{project-code}-{customer-name}-{document}-V1.0.ext`. Browser download links read the filename returned by the server; locally generated Markdown drafts use the same pattern. Imported source files keep their original filenames. Verified the Timeline link resolves to `SC123456-ECQ-Timeline-V1.0.xlsx`.
- **2026-12-09 · Proposal Organization Chart follows Manload.** The generated Organization Chart keeps the reference template’s pastel boxes, black connectors and yellow highlights, while repositioning the Project Manager, combined Assistant levels and assigned specialist roles so the layout has no unused sample boxes. Proposal drafts remain snapshots; create a fresh draft after changing Manload.
- **2026-12-09 · Flexible Organization Chart exports.** Organization Charts continue to start from the supplied reference PPTX. The approved six-role roster keeps its familiar placement; other team sizes and role mixes now reflow into centered rows of the same styled cards, with connectors and slide height adjusted to fit. A Project Manager is placed above the team when assigned; all remaining assigned members use their Manload role titles. Unassigned Team Profiles are excluded.
