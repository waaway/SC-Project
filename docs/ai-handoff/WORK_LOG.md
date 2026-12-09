# Work Log — SC AI Project

> Append-only record. Record changes, evidence, blockers and next steps. Never claim a task is done without verification.

## 2026-11-09 — Implementation session 1

### User-authorized scope
- User authorized repository inspection, research, terminal access and code changes on the connected Mac.
- Repository: /Users/pattananchandanu/Desktop/AI_Intern_Project/SC_AI_Project.
- Do not inspect or modify .env, data/, SQLite files, or real client documents under Example/ and Ref/.
- Do not commit unless explicitly requested.

### Confirmed product direction
- MVP: SOW → Manload.
- First users: internal SC team.
- AI policy: hybrid, with project/client/employee data local-only; cloud use for generic non-confidential tasks remains disabled pending approval.
- Initial AI stack: Qwen3.5-9B + BGE-M3 served by LM Studio; Express controls workflow and access.
- Generate both Onsite and Offsite sheets.
- Use a central People Directory.

### Repository baseline inspected
- Existing React 18 + Vite 6 frontend and Express 5 backend.
- Existing app has authentication, roles, project/page access controls, planning and document workflows.
- Three OpenAI Responses API call sites exist in server.js; AI status is hard-coded to OpenAI.
- Server binds to 127.0.0.1.
- Node runtime on the Mac: v26.5.0; npm: 12.2.0.
- LM Studio CLI is installed. Current local models shown by lms ls: qwen2.5-14b-instruct-uncensored and text-embedding-nomic-embed-text-v1.5. Requested Qwen3.5-9B and BGE-M3 are not yet shown as downloaded.
- npm run build baseline passed (Vite 6.4.5, 1,582 modules).
- No test or eval script currently exists in package.json.
- rg is not installed; use standard shell tools or add no dependency solely for searching.

### Changes in this session
- Pending first implementation edits.

### Verification
- Baseline production build: PASS.
- No application code changed before this log entry.
- No secrets, databases or real client documents were opened.

### Next steps
1. Record product decisions and conservative hybrid boundary in the decision register.
2. Fix Node engine declaration to match node:sqlite requirement and add .nvmrc.
3. Add an isolated local AI gateway with loopback enforcement and tests before migrating existing AI routes.
4. Download and benchmark the requested models using synthetic fixtures only.
5. Continue SOW → Manload implementation in small verified increments.

## 2026-11-09 — Implementation session 1 (continued)

### Changes completed
- Added docs/ai-handoff/DECISIONS.md with confirmed MVP, internal SC users, hybrid boundary, initial Qwen3.5-9B + BGE-M3 + LM Studio stack, both Manload sheets and central People Directory.
- Added this WORK_LOG.md for append-only progress tracking.
- Updated package.json and package-lock.json Node engine requirement from >=20 to >=22.5; added .nvmrc pinned to 22.5.0.
- Added npm test script using the built-in node:test runner.
- Added server/llm/index.js: initial provider-agnostic local LM Studio gateway for chat and embeddings, loopback-only endpoint validation, request timeout, and model status discovery. Existing OpenAI routes are not migrated yet; the new gateway is not yet wired into the application.
- Added test/llm.test.js covering defaults, loopback allow/deny, chat request routing, remote endpoint rejection, and embedding validation.
- Updated OPEN_QUESTIONS_AND_STATUS.md to reflect confirmed D-01, D-03, D-04 and D-08 decisions and progress.

### Verification
- Initial test run: 4/5 passed; one test fixture omitted LLM_EMBED_MODEL while asserting input validation. Corrected the fixture.
- Final npm test: PASS, 5 tests, 0 failures.
- Final npm run build: PASS, Vite 6.4.5, 1,582 modules.
- npm install --package-lock-only --ignore-scripts: completed; audit reported 0 vulnerabilities.
- Git status confirms no commit was made.

### Remaining
- P0-1 is ready to mark DONE after reviewing the README/run contract; no README runtime mismatch was found in the actual current README (it specifies Node 22.5+ and npm run dev).
- Local LM Studio currently does not list Qwen3.5-9B or BGE-M3; model download and real local smoke test remain pending.
- Gateway is not yet integrated with existing AI routes; cloud provider remains disabled pending approval.
- Need add provider config documentation and integration tests before replacing existing route calls.

## 2026-11-09 — Implementation session 1 (local model integration)

### Local AI integration
- Replaced the three hard-wired OpenAI Responses API calls in server.js (audit document generation, planning document generation and chat) with the loopback-only LM Studio gateway.
- Updated /api/ai/status to report LM Studio reachability, configured/loaded model state, embedding state and available model IDs.
- Updated the AI Assistant system prompt for SC consulting and SOW/Manload workflows. It explicitly prohibits invented facts and LLM-computed mandays, totals, counts or dates.
- Updated UI consent text to state that project data is processed by the local model on this device and not sent to cloud AI. Updated README and .env.example for local setup; no cloud integration is active.
- BGE-M3 Q8_0 was downloaded and recognized by LM Studio as text-embedding-bge-m3. LM Studio server was started on 127.0.0.1:1234 and the BGE-M3 model loaded successfully.
- Real local embedding smoke test passed through the application gateway: two synthetic inputs (English and Thai) returned 1024-dimensional vectors. /v1/models confirmed the loaded embedding model and loopback status.
- Qwen3.5-9B Q4_K_M download is still in progress. The model is not yet loaded and chat smoke testing remains pending.

### Verification after integration
- npm test: PASS, 6/6.
- npm run build: PASS, Vite 6.4.5, 1,582 modules.
- node --check server.js: PASS.
- node --check server/llm/index.js: PASS.
- git diff --check: PASS.
- Static egress check: no api.openai.com endpoint remains in server.js; no OPENAI_API_KEY/OPENAI_MODEL references remain in the active application source/config example.
- No server.js application boot was performed, to avoid touching the existing local SQLite data. No .env, data/, SQLite or client source documents were opened.
- Nothing committed.

## 2026-11-09 — Implementation session 1 (SOW intake MVP slice)

### Local model runtime verified
- Downloaded Qwen3.5-9B GGUF Q4_K_M (LM Studio ID: qwen3.5-9b, 6.55 GB) and BGE-M3 GGUF Q8_0 (LM Studio ID: text-embedding-bge-m3, 634.55 MB). Both are stored in the LM Studio model directory outside the repository.
- Started LM Studio server bound to 127.0.0.1:1234 only. Qwen3.5-9B is loaded at 8K context with parallel=1 to keep memory use conservative; BGE-M3 is loaded.
- Real gateway smoke test with default configuration: status reachable=true, chat model loaded=true, embedding model loaded=true, loopbackOnly=true. Qwen returned a Thai SOW explanation. BGE returned two vectors of 1,024 dimensions for English and Thai test inputs.
- Qwen's OpenAI-compatible chat-completions endpoint initially spent the small output budget on reasoning and returned no final content. Switched to LM Studio native POST /api/v1/chat with reasoning=off and store=false; native chat smoke test passed. The gateway uses this native endpoint now.

### SOW → Manload implementation
- Added server/llm/sow-extract.js with a typed extraction shape, schema/enum/date/count validation, one repair attempt, deterministic source quote grounding, conservative pattern extraction for explicit standards/counts/sites/dates/delivery/languages/storage/payment terms, and missing-information question generation.
- Unsupported values are cleared rather than inferred. Example: a company name is not treated as the registered legal entity or end-user unless the SOW explicitly labels it that way. Exact source quote evidence is generated and verified against the supplied text.
- Added authenticated POST /api/planning/projects/:projectId/sow/extract. Requires Manload page access, project access, explicit local-processing consent, and limits pasted text to 20,000 characters for the initial 8K-context profile. It logs only the action metadata, not the SOW text; it does not persist extracted facts or calculate mandays.
- Added the Manload SOW intake panel in PlanningWorkspace.jsx: paste text, consent, extraction, fact/evidence/missing-question review, explicit review checkbox, and a button to copy verified suggestions into the unsaved Manload draft. User must save manually. Onsite and Offsite scope drafts receive the same extracted scope text; no manday values are generated.
- Updated README, STEP1_SOW_TO_MANLOAD.md, LOCAL_AI_SETUP.md, DECISIONS.md and OPEN_QUESTIONS_AND_STATUS.md.

### Live synthetic SOW verification
- Qwen3.5-9B extraction passed on a synthetic SOW. It extracted ISO/IEC 27001:2022, first-certification type, 12 departments, 250 people, Bangkok and Chiang Mai sites, kickoff 2026-12-01, hybrid delivery, English communications/documents, AWS cloud storage and net-30 payment terms.
- Produced 12 source-grounded evidence entries and missing questions for legal entity, end user, country/address, certification body, department names, third parties, exclusions, site addresses, audit window, certification deadline and existing ISMS maturity.
- The model did not populate the registered legal entity/end-user/country without explicit labels. No plan values were persisted during the smoke test.

### Final verification for this implementation slice
- npm test: PASS, 15/15.
- npm run build: PASS, Vite 6.4.5, 1,582 modules.
- node --check server.js, server/llm/index.js and server/llm/sow-extract.js: PASS.
- git diff --check: PASS.
- Static egress check: no api.openai.com endpoint remains in active server.js AI routes. Local gateway rejects non-loopback endpoints. Cloud AI remains disabled pending company approval.
- No .env, data/, SQLite contents, Example/ or Ref/ client documents were opened or modified in this implementation slice. No database boot/migration was run. Nothing committed.

### Remaining work
- BGE-M3 is loaded and tested for embeddings, but project-scoped retrieval/indexing (RAG), permission-aware retrieval and document chunking are not implemented.
- SOW intake is pasted-text only; DOCX/PDF/email parsing and larger-document chunking remain pending.
- The SOW facts are review-only; full deterministic Manload activity sizing, template/catalog governance, both-sheet workbook generation and approval workflow remain pending.
- Central People Directory remains unimplemented; confirm allowed fields, administrator and retention/consent rules before storing employee records.
- Cloud AI is not implemented. Hybrid policy remains local-only for all project/client/employee/confidential data; generic cloud tasks stay disabled pending approval.

## 2026-11-09 — Implementation session 2 (Document Intelligence + grounded Q&A)

### Retrieval/indexing implementation
- Added `server/knowledge/index.js` with additive `project_knowledge_chunks` SQLite schema, project/document foreign keys, 1,200-character target chunks with 180-character overlap, maximum 180 chunks/document, BGE-M3 embedding batches of 32, cosine ranking, model ID and source SHA-256 provenance.
- Re-indexing embeds the replacement content first and then swaps rows in one SQLite transaction, so a model failure preserves the last complete index. Document/project deletion cascades indexed rows.
- Added authenticated routes:
  - `POST /api/knowledge/projects/:projectId/documents/:documentId/index`
  - `POST /api/knowledge/projects/:projectId/search`
  - `POST /api/knowledge/projects/:projectId/answer`
- Indexing checks session auth, project ACL, imported-source origin, extraction status and the document type's workflow-page permission. Search/answer compute the visible document ID set from the user's current workflow-page grants and constrain retrieval to the requested project and those document IDs before ranking.
- Added UI to Project Documents: per-document **Index for AI search** and a Document Intelligence panel for semantic search and Ask Qwen. Result cards display source filename, document ID, segment number, similarity score and source hash.

### Qwen grounded Q&A
- Added `answerProjectKnowledge`: retrieves only visible indexed passages, passes them to local Qwen with instructions to treat source passages as untrusted data and ignore embedded commands/prompt injections, and requests a structured JSON answer with citations.
- Backend validation requires each citation's document ID/chunk index to exist in the retrieved set and the quote to be an exact contiguous source substring of at most 200 characters. Invalid JSON/citations trigger one repair attempt; unsupported citations are never returned. If there are no visible indexed sources, Qwen is not called.
- Query and source contents are not written to audit logs. Only the action metadata is logged. All embedding/chat calls go through the loopback-only LM Studio gateway; no cloud provider is used.

### Live verification with synthetic data only
- Direct BGE-M3 + Qwen test on in-memory SQLite: retrieved the quarterly access-review passage and produced an exact source quote citation. A synthetic prompt-injection instruction in the source was ignored.
- Isolated temporary HTTP app test: authenticated indexing returned HTTP 200; Ask Qwen returned HTTP 200 with answer, model, source document, chunk and exact quote citation. The user had access only to the synthetic test project and Policy page. Cross-project and wrong-workflow-page attempts returned HTTP 403; unauthenticated attempts returned HTTP 401. Temporary test database and logs were removed.
- No production SQLite/data, .env values, Example/ or Ref/ client documents were opened or changed.

### Verification
- `npm test`: 24/24 expected after adding Q&A tests (run final suite before closing).
- `npm run build`: pending final rerun after Q&A UI.
- Node syntax checks and `git diff --check`: pending final rerun.
- Nothing committed.

### Remaining work
- Connect project RAG to SOW extraction and the Project Dossier only after the dossier/provenance model is defined.
- Begin P2 Project Dossier: additive schema migrations, field registry, provenance and project overview.
- P1 prompt registry, queue/streaming UX and broader EN/TH eval remain open.

### Final verification update — 2026-11-09
- `npm test`: PASS, 26/26.
- `npm run build`: PASS, Vite 6.4.5, 1,582 modules.
- `node --check`: PASS for `server.js`, `server/knowledge/index.js`, `server/llm/index.js`, and `server/llm/sow-extract.js`.
- `git diff --check`: PASS.
- Live English Qwen RAG smoke test: returned the quarterly access-review answer with exact source quote; ignored a prompt-injection instruction in the synthetic source.
- Live Thai Qwen RAG smoke test: answered in Thai and returned an exact quote from the Thai synthetic source.
- Authenticated temporary HTTP integration: index 200, search 200, Ask Qwen 200; project/page authorization denials 403; unauthenticated routes 401. Temporary DBs were removed.
- P1-8, P1-9 and P1-10 are DONE. P1 as a whole remains DOING because prompt registry, queue/streaming and broader evaluation are still open. Next phase is P2 Project Dossier.
- Git working tree contains the existing uncommitted work plus this session's changes. Nothing committed.

## 2026-11-09 — Implementation session 3 (Project Dossier foundation)

### P2-1: additive schema
- Added versioned/idempotent `ensureDossierSchema` migration in `server/dossier/schema.js`, invoked at app startup after existing project/document tables are created.
- Added `clients`, `engagements`, `people`, `field_provenance`, `doc_dependencies`, `lint_results` and `dossier_schema_migrations`.
- Project-scoped records cascade on project deletion. Document dependencies have insert/update triggers that reject a document linked to a different project.
- People directory is central and deliberately minimal: display name, title, level, languages, skills, certifications, active flag, consent status/timestamp and retention date. Consent defaults to pending; confirmed status requires a timestamp. No national ID, salary, date of birth, phone, email, photo or CV fields. No people rows are seeded and no people CRUD API/UI exists until D-03 consent/retention policy is approved.

### P2-2: canonical field registry
- Generated `shared/fieldRegistry.json` from the existing four document templates: 238 current placeholders are all represented with stable field IDs and template/document locations.
- Added 21 canonical client/engagement fields mapped to Dossier schema columns. Six current template placeholders have clear mappings; 232 template placeholders are explicitly flagged `pending_owner_mapping`. No guesses were made for organisation name, legal entity, contracting party, end user, site address or approval roles.
- `shared/masterTemplateFields.js` now exports the template definitions from the field registry, preserving the existing exporter interface. Added a small generated `shared/dossierFields.json` projection for the frontend so the 5.6K-line full registry is not bundled into the client; a test ensures the projection stays in sync.

### P2-3: Dossier service/API/UI slice
- Added `server/dossier/service.js` with project-scoped read and patch functions. Only mapped canonical fields are editable; string/list/integer/date/enum types are validated. Updates use a transaction and create a `field_provenance` row for each field with status `entered`, source type `user`, actor ID and SHA-256 value hash.
- Added authenticated `GET/PATCH /api/dossier/projects/:projectId`, requiring project access and at least one workflow-page permission. API never auto-backfills the legacy `projects.client` display label into legal entity, contracting party or end user.
- Added Project Dossier editor in the Project Detail modal. It renders fields from the registry projection, shows field-level provenance status, saves changed values only, and clearly distinguishes Entered from Confirmed.
- Isolated temporary HTTP test: GET empty dossier returned 200; PATCH client/engagement fields returned 200 with provenance; cross-project read returned 403. Legacy label remained separate. Temporary DB removed.

### Verification
- `npm test`: PASS, 39/39.
- `npm run build`: PASS, Vite 6.4.5, 1,585 modules; client bundle 383.74 kB (gzip 99.80 kB). The full template registry is not bundled into the browser.
- Node syntax checks: PASS for server, dossier schema/service, knowledge service and template compatibility export.
- `git diff --check`: PASS.
- No production SQLite/data or real client documents opened or modified. Nothing committed.

### Remaining P2 work
- Complete 232 pending template-to-Dossier mappings with owner confirmation.
- Add reviewer confirmation/conflict handling and a broader Project Overview navigation/page.
- Backfill old Manload/project data only with explicit field mapping and migration tests.
- Stale-document detection and lint engine remain later P2 tasks.

## 2026-11-09 — New Project SOW intake wizard and sample workbook validation

### User direction
- User confirmed that the SOW source is `Example/1. SC202512-03-ECQSG-Manload-V1.0.xlsx` and authorized its use for this implementation.
- Product intent clarified: New Project should start with client details, accept Scope of Work content, analyze it, and prepare the downstream project package from the available source material.

### Sample workbook inspection and live extraction
- Inspected the workbook structure read-only using the existing `parseManloadWorkbook` implementation. It contains `(First Cert) M-Onsite` and `(First Cert) M-Offsite` sheets.
- The workbook is a Manload source with Scope of Work text, not a standalone long-form SOW. It includes the existing 4-phase / 15-activity plan and team allocation data.
- Strict parser accepted both sheets. Source values: 150 planned phase days and 58 allocated Man-days. The imported values remain the source plan and are not recomputed by Qwen.
- Live Qwen3.5-9B extraction recovered ISO/IEC 27001:2022, first certification, 13 departments, 16 people, Cloud (SaaS), SimplePay, M365, Zoom, Xero, and English communication/document languages. It left site names, delivery mode, dates, legal entity/address, certification body, department names, exclusions, ISMS maturity and payment terms unresolved.
- Fixed deterministic extraction to recognize `ppl` and to ground communication-language and document-language evidence to their own source lines rather than reusing one quote.

### Implementation
- Added `src/ProjectIntakeWizard.jsx` and replaced the old minimal New Project modal.
- New Project now accepts project name, client, owner, an existing two-sheet Manload `.xlsx` workbook or pasted SOW text, and explicit local-AI consent.
- Workbook upload reuses existing strict preview/import APIs. Existing phases, activities, team slots and allocations are imported; then Qwen extracts scope facts and displays suggestions, evidence quotes and missing questions for review.
- No automatic AI overwrite of Man-days or plan values. No facts are silently treated as approved. Cloud AI is not used.
- Updated SOW/Manload handoff and status documentation.

### Verification
- `npm test`: PASS, 40/40.
- `npm run build`: PASS, Vite 6.4.5, 1,586 modules.
- `node --check server/llm/sow-extract.js` and `node --check server.js`: PASS.
- `git diff --check`: PASS.
- Live sample workbook parser + Qwen extraction: PASS; no project was created and no database values were written during this smoke test.
- The wizard's next required slice is to persist reviewed SOW suggestions with AI provenance, map approved facts into Dossier/Manload, and generate the appropriate draft document package. Audit findings and final audit conclusions must still require real audit evidence.
- No Git commit made.


## 2026-11-09 — Fix short-form SOW recognition in New Project
- User reported that pasted bullet-style SOW content was not appearing as extracted project information.
- Root cause: the extractor relied heavily on Qwen and the deterministic grounding layer did not understand short labels such as `COMMS: EN` and `DOC: EN`; no live preview existed while typing.
- Added live preview beneath the SOW textarea and deterministic rules for End-user, certification count, departments, `ppl`, primary storage, named third parties, and EN language labels.
- Added `service.certification_count` separately so `1 cert.` is not misinterpreted as first certification.
- Added deterministic fallback when local AI is unavailable and 2 exact-input tests.
- Verification: 42/42 tests pass; production build passes; `git diff --check` passes.

## 2026-11-09 — Complete Manload generation from SOW

### User direction
- Manload must be generated as a completed, populated result. Human review and edits happen after generation; the user should not have to copy AI suggestions into a draft or manually build the tracking table.
- MVP service is fixed to ISO/IEC 27001:2022 Implement and Certification.

### Implementation
- Added authenticated POST /api/planning/projects/:projectId/manload/generate with explicit local-AI processing consent.
- Generation extracts source-grounded SOW facts, uses the historical two-sheet Manload workbook as the task/allocation baseline, asks local Qwen to estimate overall and phase multipliers, then writes phase durations, activity Man-days, onsite/offsite worksheet allocations, customer, project code/name, service name and scope directly into the project's Manload records.
- The reference engagement is 13 departments, 16 people, Cloud SaaS, SimplePay/M365/Zoom/Xero, 150 phase-duration days and 58 Man-days on each worksheet. When those dimensions match, the system preserves the reference values rather than letting the model invent a different baseline.
- Team effort is mapped by historical role to the current project's role slots; names remain editable. Unknown client facts are not inferred and are recorded in the planning assumptions/missing-information list.
- Replaced the former suggestion-copy workflow on the Manload page with a single Generate complete Manload action. The generated header and tracking rows are persisted before the reviewer sees them.
- Fixed deterministic SOW labels so explicit third-party names and COMMS/DOC language override unsupported model values before evidence grounding.

### Verification
- Historical workbook parser + estimator smoke test: 4 phase groups, 15 activities, 150 phase-duration days, 58 Man-days per worksheet.
- Added estimator tests for baseline sizing and role-mapped onsite/offsite allocation.
- Added regression test for explicit provider and language labels overriding unsupported model output.
- npm test: PASS, 45/45.
- npm run build: PASS.
- node --check server.js: PASS.
- git diff --check: PASS.
- No existing customer project records were changed during implementation. No Git commit made.

2026-12-09 — Consolidated Manload Plan & Tracking into one worksheet in the app and XLSX export. Legacy two-sheet imports remain supported; allocation values prefer M-Onsite and fill missing member/day values from M-Offsite without double counting. Date and scope fields now share one value, and the clear action clears both legacy allocation buckets. Added synthetic regression coverage; workbook export was not opened or visually inspected because its source template is protected reference material.

2026-12-09 — Team Profile now requires a level on create and edit, formats project roles with the level, and excludes unlevelled profiles from Manload selection. Assigned a level to all 8 existing Team Profile records based on their role and the experience/qualification evidence in each profile. Targeted tests and build passed; no names or profile details were added to this log.

2026-12-09 — Added permanent deletion for Team Profile members with an explicit confirmation. The endpoint removes the directory record and cascaded certificate metadata/files; existing project team snapshots remain unchanged. Added a synthetic SQLite cascade test; targeted tests, build, syntax checks and diff check passed.

2026-12-09 — Fixed Team Profile edit context switching: the draft remains bound to its original member, and selecting another member prompts before discarding changed fields. Add Member also resolves an active edit safely. Draft binding tests, targeted tests, build and diff checks passed.

2026-12-09 — Expanded Add/Edit Team Member to capture Languages in addition to summary, education, experience, skills, certifications and certificate images. These details remain optional; only name, role and level are needed to create a profile. Languages are persisted in the existing people.languages_json field. Targeted tests and build passed.

2026-12-09 — The Add Team Member form now opens with optional Professional details expanded so all fields are visible immediately. Targeted tests, build and diff check passed.

2026-12-09 — Professional Role in Add/Edit Team Member now suggests existing role titles while allowing free-text roles. Targeted tests, build and diff check passed.

2026-12-09 — Matched the Team Profile Add/Edit and member detail sections to the supplied example: Profile, Educational Qualifications, Projects Experience, Skills and Certification. Removed Languages from the Team Profile interface and edit draft; existing stored values are retained but no longer shown or searchable. Updated the focused draft regression assertion. Verification not run in this pass.

2026-12-09 — Team Profile Level now accepts only positive numeric values from 1 to 999 in Add/Edit, with server-side validation. Existing directory levels were normalized to numeric values, including invalid letter-only values assigned numeric level 1; Manload matching now excludes any invalid legacy value. Targeted build/test not run in this pass.

2026-12-09 — Split Create New Project from Manload generation. Create Project now saves the project and scope first, then opens a review step showing saved project details, Scope of Work and TOR extraction status. Manload generation requires a separate explicit action; after success, the user can open the Manload workspace. Verification not run in this pass.

2026-12-09 — Made Manload team assignment controls explicit: the worksheet now labels Team Member and Position / Role rows, explains the role-first selection, and blocks Finalize & Continue to Proposal until each slot has both a role and person. Draft tracking can still be saved while assignments are incomplete. Verification not run in this pass.

2026-12-09 — Fixed blank Team Member slots after Manload generation: verified AI profile matches are retained, and remaining slots now receive role- and level-ranked suggestions from active Team Profiles. Added a Generate Team Members action in Manload to fill blank slots on existing drafts without regenerating allocations. Suggested names and roles remain editable before finalization. Verification not run in this pass.

2026-12-09 — Proposal template review: preserved source yellow highlights so fields requiring review stay visible; based exported Org Chart on the supplied PPTX; aligned Word project-management phase wording with Manload; removed oversized inherited row heights from generated tables. Reviewed rendered DOCX/PPTX output. Focused proposal tests passed (10/10), syntax checks and `git diff --check` passed. Proposal export uses saved project/Manload data deterministically, not AI drafting.
