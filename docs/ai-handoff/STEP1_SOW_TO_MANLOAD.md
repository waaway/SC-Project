# Step 1 — SOW → Manloading Plan & Tracking

## Implementation status — 2026-11-09

- Added authenticated endpoint `POST /api/planning/projects/:projectId/sow/extract` (Manload page permission + project access required).
- New Project now accepts either a strict two-sheet Manload `.xlsx` workbook or pasted SOW text. For a workbook, the existing `parseManloadWorkbook` validator previews and imports both Onsite/Offsite phases, tasks, team slots and allocations before Qwen analyzes the combined scope text. Pasted text remains capped at 20,000 characters for the initial 8K-context profile. DOCX/PDF/email SOW upload remains pending.
- Uses local Qwen through LM Studio only. Request requires explicit `confirmLocalAIProcessing: true`; no cloud provider is called.
- Returns structured SOW facts, verbatim evidence quotes with deterministic source-match verification, and missing-information questions. Validates schema, ISO-8601 dates, enum values, counts and source-grounded quotes; retries once if validation fails.
- Extraction is a suggestion only. The New Project wizard displays facts, verbatim evidence and missing questions after creation. Extracted facts are not yet persisted to the Dossier or project plan, and cannot change imported mandays. Human review and the deterministic sizing engine are still required.
- Unit tests cover schema validation, evidence quote grounding, deterministic extraction patterns, retry behavior and input limits. A live Qwen3.5-9B test against the sample Manload workbook extracted ISO/IEC 27001:2022, first certification, 13 departments, 16 people, cloud SaaS storage, four third parties and English communications/documents. The workbook independently validates to 4 phases, 15 activities, 150 phase days and 58 allocated Man-days. Missing facts remain questions. No extracted plan values were persisted.
- Project Document Intelligence now supports local BGE-M3 indexing, project/page-permission-filtered semantic retrieval, and Qwen answers with exact source-quote validation. This remains a separate project Q&A feature and is not yet connected to SOW extraction or Manload sizing.

Product owner's description (paraphrased): after talking with the customer we receive a **Scope of Work (SOW)**. We then fill in what is missing — *what we will use* (activities, templates, tools, deliverables) and *who* (people and roles) — to produce the Manloading Plan and Tracking workbook. Information entered here must flow automatically into later documents when available.

## 1. What the sample Manload contains (ground truth for the first template)

Workbook: 2 sheets, `(First Cert) M-Onsite` and `(First Cert) M-Offsite`. They are identical except (a) their own date and scope-text cells and (b) the allocation of activity D1, which sits in an *onsite* column in the Onsite sheet and an *offsite* column in the Offsite sheet. Reading: two commercial scenarios of the same plan (both Onsite and Offsite are confirmed — D-04).

Header: customer name, project code, date, project name, service name, scope of work (multi-line text), security consultant (our entity), revision, prepared by.
Columns: `CODE | DESCRIPTION | PAYMENT TERMS | DURATION (DAY) | Manday | then 4 role slots × (OFFSITE, ONSITE)`.
Role slots (also in `shared/manload.js`): Project Manager Level 1 · Consultant Level 3 · Consultant Level 2 · Project Manager Assistant Level 1. Group label above slots: "Quality and Other Standard Planned MD".
Formulas: `Manday = SUM(person cells)`, `Total Day = Σ phase durations`, per-person totals, `% Man loading = person total / total mandays`.

| Phase (duration) | Code | Activity | MD | Role split in sample |
|---|---|---|---|---|
| 1 (30 d) | A1 | Kick off meeting | 1 | PM L1 0.5 + Consultant L2 0.5 |
| | A2 | Gap Assessment | 4 | Consultant L2 |
| | A3 | Scope and set up roles and responsibilities | 2 | Consultant L2 |
| 2 (45 d) | B1 | Review of ISMS Policies & Procedures | 24 | Consultant L2 |
| | B2 | Risk Workshop, Assessment & Treatment Planning | 5 | Consultant L2 |
| | B3 | Business Continuity Plan Draft Scenario & Test (TTX) | 5 | Consultant L2 |
| 3 (45 d) | C1 | Internal Audit Workshop | 1 | Consultant L2 |
| | C2 | Internal Audit | 4 | Consultant L3 (offsite) |
| | C3 | Internal Audit Report, CAR Process | 4 | Consultant L3 (offsite) |
| | C4 | Management Review | 1 | Consultant L2 |
| | C5 | Objectives Measurement and Evaluation | 1 | Consultant L2 |
| | C6 | Corrective Action (Internal Audit) | 1 | Consultant L2 |
| 4 (30 d) | D1 | External Audit Stage 1 (review), Stage 2 (Final Audit) (Support) | 3 | Consultant L2 (onsite in Onsite sheet) |
| | D2 | Corrective Action (External Audit) | 1 | Consultant L2 |
| | D3 | Close meeting | 1 | PM L1 0.5 + Consultant L2 0.5 |

Totals: 150 days, **58 mandays** (phase split 7 / 34 / 12 / 5). Role totals: PM L1 = 1 (1.7 %), Consultant L3 = 8 (13.8 %), Consultant L2 = 49 (84.5 %), PM Assistant slot unused. Scope text in sample: `1 cert · 13 departments, 16 people · primary storage cloud (SaaS) · 3rd parties (HR/payroll + cloud/SaaS providers) · comms EN · docs EN`.
Structure insight: the internal-audit activities (C2, C3) are done by a different, more senior person than the consultant who implemented phases 1–2 (auditor independence). Keep this as a configurable rule.

## 2. End-to-end flow (UI)

1. **Intake** — paste SOW text / drop an email, DOCX, PDF. Left pane: source. Right pane: extracted facts (each with the quoted source span, confidence, and status `suggested`). Missing/uncertain items are highlighted and turned into **questions to ask the customer** (ordered by effect on mandays).
2. **Pick a service template** — e.g. "ISO/IEC 27001:2022 — first certification" (seeded from the sample). Other templates (surveillance, recertification, PCI DSS, ISO 27701, SOC 2, NIST CSF…) are added by the owner as data, not code (D-02).
3. **Proposed plan grid** — phases × activities × role slots, onsite/offsite toggle per cell, live totals, a rationale chip per changed number ("+4 MD: 13 departments vs template 10").
4. **Staffing panel** — assign real people to the four slots; shows skills/certs match, language, and monthly utilisation; warns on conflicts.
5. **Validate & approve** — run rules M-01…M-10 (below); reviewer/manager approves (existing approve flow); changes after approval clear approval (existing behaviour).
6. **Export** — fill the firm's real Manload workbook (both sheets) — exporter already exists (`exportPlanningManload`), keep formulas.
7. **Track** (§7) — planned vs actual mandays per activity/person.
8. **Propagate** — publish to the dossier so Timeline, Proposal, Kick-off, Org chart, Team Profile and Audit Plan pre-fill (see `ROADMAP.md` Phase 4).

## 3. SOW facts schema (LLM extraction target; all optional, unknown = `null`)

```json
{
  "client": { "legal_name": null, "end_user": null, "country": null, "address": null },
  "service": { "type": null, "standards": [], "certification_type": "first|surveillance|recert|null", "certification_body": null },
  "scope": { "departments": [], "department_count": null, "headcount_in_scope": null,
             "sites": [], "primary_storage": null, "third_parties": [], "exclusions": [] },
  "delivery": { "mode": "onsite|offsite|hybrid|null", "comms_language": null, "doc_language": null },
  "dates": { "kickoff": null, "audit_window": null, "certification_deadline": null },
  "maturity": { "existing_isms": "none|partial|mature|null", "existing_documents": [] },
  "commercial": { "payment_terms": null, "budget_cap": null },
  "special_requirements": [],
  "evidence": { "<field path>": { "quote": "…", "confidence": 0.0 } },
  "missing": [ { "field": "scope.sites", "why_it_matters": "…", "question": "…" } ]
}
```
Rules: dates in ISO-8601; never infer a number that is not in the text (e.g. do not turn "small team" into 10); copy a ≤ 200-char quote per extracted field; Thai and English inputs both supported.

## 4. Activity catalog (what "we will use" per activity)

Each catalog row = `code, name, phase, default MD by role, default onsite/offsite, required inputs, deliverables/outputs, firm template(s) used, tool(s), prerequisites, independence flag`. Seed the "ISO 27001 first cert" template from §1, then extend with these *proposed* attributes (to be confirmed/edited by the owner — they are not in the sample):

| Code | Typical inputs | Typical outputs / templates used | Notes |
|---|---|---|---|
| A1 | signed SOW, contact list | Kick-off deck (doc 4), project plan | confirms comms channel + evidence upload site |
| A2 | client docs, interviews | Gap assessment checklist (same workbook family as doc 6.1) + gap report | baseline later used by the audit report |
| A3 | org info | ISMS scope statement, roles & responsibilities | feeds ISMS Manual placeholders |
| B1 | draft policies/procedures | Policy/Procedure masters (doc 10), review comments | biggest driver of effort; scales with number of documents |
| B2 | asset list | risk workshop, risk assessment & treatment workbook | |
| B3 | BCP draft | BCP scenario + TTX record | |
| C1–C3 | audit scope, evidence | audit plan (5), checklist (6.1), notes (6.2), closing deck (7), report (8), CARs (9) | independence flag: auditor ≠ main implementer |
| C4–C6 | audit results | management-review minutes, objectives/KPI evaluation, corrective-action follow-up | |
| D1–D3 | CB schedule | CB-audit support notes, corrective-action tracking, closing meeting | CB selection is an "Additional service" in the proposal |

## 5. Sizing engine (deterministic; LLM never changes numbers)

`mandays(activity) = template_default × Π(multiplier_i) + additive_j`, rounded to 0.5, with each applied factor recorded as a human-readable rationale. Candidate drivers (**hypotheses — there is only one historical sample, n = 1**): number of departments, in-scope headcount, number of sites, number of third parties/SaaS providers, existing-ISMS maturity, document language ≠ English, delivery mode (hybrid adds travel/onsite), certification type (first vs surveillance vs recert), requirement for extra standards.
- Seed multipliers as simple, editable tables in the DB (admin UI), **not** hard-coded.
- Calibrate with real history: collect ≥ 10–20 past manloads (anonymized) → fit/validate (suite E2). Until then label output "template-based estimate".
- Phase durations (calendar days) come from the template and the target dates; mandays and durations are independent in the sample (150 days / 58 MD).

## 6. Staffing (rules first, LLM only to explain)

- Four role slots as in the sample; slots are configurable per template.
- People come from the firm directory (`people`): level, languages, certifications (e.g. lead-auditor certificate for C2/C3), current utilisation by month.
- Constraints: required certification per activity; independence (C2/C3 auditor ≠ main B-phase consultant, configurable); capacity (mandays in a window ≤ available working days × availability); language of client; preferred PM.
- Output: ranked suggestions with reasons ("holds lead-auditor cert; 62 % utilised in Aug"). The user picks; nothing is auto-assigned.
- The LLM may parse free-text constraints ("client wants Thai-speaking consultant, no travel in August") into structured constraints, shown for confirmation.

## 7. "Tracking" (planned vs actual) — needs owner confirmation (D-05)

The sample is planned-only although the title says "and Tracking". Proposed minimum: `actual_mandays` entries (date, person, activity, onsite/offsite, hours/days, note); views: per activity (planned/actual/remaining/variance), per person per month (utilisation), per phase burn-down, forecast at completion; flags when variance > 10 % or a phase end date passes with open work; weekly reminder list; export to a "Tracking" sheet in the same workbook. Entries are internal time data, no client content.

## 8. Validation rules (code, not LLM)

| ID | Rule |
|---|---|
| M-01 | Row manday = Σ person onsite+offsite cells |
| M-02 | Total days = Σ phase durations; each phase duration > 0 |
| M-03 | Total mandays = Σ rows; Σ % loading = 100 % (±0.1) |
| M-04 | Every activity has ≥ 1 assigned slot with MD > 0 (or is explicitly "not applicable") |
| M-05 | Onsite and Offsite sheets differ only in cells marked as scenario-specific (flag unintended divergence) |
| M-06 | Capacity: per person, MD in any window ≤ working days × availability |
| M-07 | Independence: C2/C3 auditor ≠ main implementer of B1/B2 (configurable) |
| M-08 | Required certification present for assigned person |
| M-09 | Header consistency with dossier (client, project code, dates, departments, headcount) — also lint L-01/L-03/L-05 |
| M-10 | Dates: start ≤ end, working-day calendar (weekends + client/holiday calendar), activity windows within phase |

## 9. API & code touch-points (propose; keep existing routes working)

Existing to reuse: `parseManloadWorkbook` (`server/documents.js` ≈L750), `exportPlanningManload` (≈L676), routes `manload/import-preview`, `import-apply`, `clear-days`, `complete`, `reopen`, `team-slots`, `plan PUT`, `phases`, `team` (`server.js` ≈L1018–L1302), `shared/manload.js`.
New: `POST /api/planning/projects/:id/sow/extract` (text|file → suggestions), `POST …/sow/confirm`, `POST …/manload/propose` (template + sizing + staffing → suggested allocations), `GET …/manload/validate`, `POST|GET …/manload/actuals`, admin CRUD for `service_templates`, `activity_catalog`, `sizing_rules`, `people`.
Prompts (versioned in `server/prompts/`): `sow_extract.v1` (schema in §3), `sow_questions.v1` (≤ 8 customer questions ordered by effect on mandays), `sizing_explain.v1` (explain rule-produced deltas in ≤ 2 sentences each; cannot alter numbers).
UI: new "SOW & Plan" workspace in `src/PlanningWorkspace.jsx` (or a sibling file) following the 7 steps above.

## 10. Acceptance criteria for Step 1

1. From a synthetic SOW (EN and TH versions), extraction fills ≥ 90 % of required fields correctly, leaves unknowns null and lists ≥ 80 % of the truly missing items as questions (suite E1).
2. Selecting the seeded template and the sample's facts reproduces the sample Manload **exactly** (58 MD, 150 days, role totals 1 / 8 / 49) — golden test.
3. Changing departments/headcount changes mandays by the configured rules, each change shown with a rationale; totals/% load are correct to 0.01.
4. Exported XLSX opens in Excel with formulas intact, both sheets populated, no `#VALUE!`.
5. All M-rules run and block approval on errors; warnings can be overridden with a reason (audit-logged).
6. No client data leaves loopback during the whole flow (egress test passes).
7. Approved plan data is available to the dossier and pre-fills at least Timeline and Kick-off in Phase 4.

## 11. Risks

Only one historical sample → sizing is rule-based until more data exists; SOW quality varies (ask, don't guess); small local model may mis-extract Thai/mixed text (E1 will show); template/people ownership and who may edit them needs a decision (D-02, D-03); onsite vs offsite semantics unconfirmed (D-04).

- Project Dossier now provides a shared client/engagement fact editor with field-level provenance. SOW extraction suggestions are not yet automatically applied to the Dossier; the next integration must require user review and preserve the original quote/evidence.


### 2026-11-09 — Short-form SOW labels and live intake preview
- Added live deterministic preview under the New Project SOW textarea so explicitly labelled facts appear while the user types, before project creation.
- Added deterministic extraction for `End-user`, `1 cert.`, department/headcount shorthand (`ppl`), `Primary Storage`, `3rd parties` (SimplePay, M365, Zoom, Xero), `COMMS: EN`, and `DOC: EN`.
- Added `service.certification_count` separately from `certification_type`; `1 cert.` does not imply first certification.
- Added a deterministic fallback so explicit facts can still be surfaced when the local model is unavailable. Unknown values remain missing questions.
- Added exact-input unit tests for the short-form bullet content.
