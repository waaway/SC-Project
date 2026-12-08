# Workflow & Data Flow (documents 1–10)

Source: full read of the sample project folder (`Example/`), except that the 15-page audit note (6.2) is a scanned/printed PDF with no text layer and was only skimmed visually (pages 1, 9), and the policy masters (10.x) were read for structure and placeholders, not every paragraph.
Sample project code: `SC202512-03-ECQSG` (ISO/IEC 27001:2022, 1st certification, ~13 departments / ~16 people, cloud/SaaS primary storage, English comms+docs).

## 1. The ten steps at a glance

| # | Document | Format | Main inputs | Auto-fillable from dossier | Needs human/AI judgment |
|---|----------|--------|-------------|----------------------------|-------------------------|
| 1 | Manloading Plan & Tracking | XLSX (2 sheets: M-Onsite, M-Offsite) | Customer SOW | header, scope text, phases, activity list, durations, per-person onsite/offsite mandays, totals, % loading | sizing of mandays, who is assigned, onsite vs offsite choice |
| 2.1 | Technical Proposal | DOCX (~210 body elements, 20 tables) | SOW, Manload, team, timeline | client/parties, scope table, phase tables, contacts, roles table, deliverables, doc status table | comply table, solution wording, client-specific requirements |
| 2.2 | Organization Chart | PPTX (1 slide) | team + roles | all names/titles | layout only |
| 2.3 | Timeline (Gantt) | XLSX (sheets V1..V4, WORKDAY formulas, conditional formatting) | Manload activities, start date, holidays | codes, descriptions, departments, durations, start/end | start-date sequencing, client availability |
| 3 | Team Profile | DOCX (7 profiles, many images) | people directory | name/title/education/skills/certs/experience | which people, tailoring of profile text |
| 4 | Project Kick-off | PPTX (16 slides) | scope, phases, deliverables, team, timeline image | scope, 150 days / 58 man-days, activities per phase, deliverables with "within N days", contact table | org profile text, comms channels |
| 5 | Internal Audit Plan | DOCX | client, scope, audit dates, auditors, auditees, ISO themes | project info table, objective, approach, scope table, team, agenda skeleton | agenda timing, expected-evidence wording |
| 6.1 | Internal Audit Checklist | XLSX: Dashboard, Scope, Clause 4-10 (25 rows), Annex 5-8 (93 rows) | audit plan, document register, notes | control list, requirement text, expected-evidence list, dashboard counts, person-in-charge | findings text, result (C / OFI / NC-minor / NC-major) |
| 6.2 | Audit Note | PDF (printed from a notes app; 15 pp; no text layer) | live interviews | session header, topic list from agenda | everything the auditor writes (raw shorthand notes) |
| 7 | Closing Meeting deck | PPTX→PDF (15 slides) | plan, checklist results | engagement/scope slides, criteria table, findings summary table, next steps/CAR due date | conclusion wording |
| 8 | Internal Audit Report | DOCX | plan, checklist, findings, baseline (gap assessment) | intro, objectives, method, scope, schedule table, findings table (clause, result, evidence, risk/impact) | summary vs baseline, conclusion, recommendations |
| 9 | CAR forms | XLSX: Cover, Revision History, one sheet per finding (CAR-IA001..IA011) | findings | CAR no., date, requestor, department, classification, problem description | root cause, actions, dates (client fills sections 2–3) |
| 10 | Policy/Procedure pack | DOCX masters: ISMS Manual (PL-01), IT Security Policy, Internal Audit Procedure (PC-03), User Access Mgmt Procedure (PC-10) | client intake | org name, scope, sites, roles, frequencies, tool names via `[PLACEHOLDER]` tokens (hundreds in the IT Security Policy) | context tables, risk text, client-specific controls |

## 2. Data dependencies (what feeds what)

```
SOW ──► [1 Manload] ──► activities, mandays, phases, team slots
          │                   │
          │                   ├─► [2.3 Timeline]  (activity codes, durations, start dates)
          │                   ├─► [2.1 Proposal]  (phase tables, roles, deliverables, timeline image)
          │                   └─► [4 Kick-off]    (150 days / 58 MD, activities, deliverables, timeline image)
People directory ─► [1 team slots] ─► [2.2 Org chart] ─► [2.1] ─► [3 Team profile] ─► [4]
Client intake (name, address, scope, depts, 3rd parties) ─► [2.1] [4] [5] [6.1 Scope] [7] [8] [10 placeholders]
[1/2.3 schedule] ─► [5 Audit plan dates/agenda] ─► [6.1 checklist header] ─► [7 deck] ─► [8 report]
[10 policy pack doc codes] ─► [6.1 "Expected evidence" column]
[6.2 audit notes] ─► [6.1 findings column] ─► [7 summary] ─► [8 findings table] ─► [9 CAR per finding]
[Gap assessment baseline, phase 1] ─► [8 "summary vs baseline"]  (baseline file is NOT in the sample folder)
```

Rules visible in the sample that should become code:
- Manload: `Manday(row) = SUM(per-person onsite+offsite cells)`; `Total Day = Σ phase durations`; `% load(person) = person total / total mandays`. Phase durations (30/45/45/30 = 150 days) are *calendar-style durations*, separate from mandays.
- Timeline: `End = WORKDAY(Start, Duration-1)`; durations are in **working days**; phase rows summarise their children.
- Findings classification and CAR timing (from the closing deck): Conformity; OFI (response/closure optional); Minor NC (respond within 15 days, close within 90 days, CAR mandatory); Major NC (respond within 15 days, close within 30 days, CAR mandatory).
- Findings are expressed as **Requirement / Discrepancy / Evidence** and carry **Risk / Impact** in the report.
- Checklist dashboard counts are sums over rows by result code; compliance % = Comply / Total. These must be computed, not typed (the sample dashboard holds hard-coded numbers).
- One CAR sheet per finding (the sample has 11 CARs for 11 findings, including OFIs).

## 3. Observations in the sample that are NOT consistent (lint-rule candidates)

These are real drift/copy-paste problems seen *in the sample*. They are exactly what a dossier + consistency checker prevents. IDs are used by the eval set (see `ARCHITECTURE_LOCAL_AI.md` §7). Confirm each with the product owner before treating as a defect — some may be deliberate.

| ID | Where | What was observed |
|----|-------|-------------------|
| L-01 | Manload vs Proposal/Plan/Report | Customer shown as the consultancy's own Singapore entity in the Manload header, with a different "end-user" in the scope text, while all other documents use a third name. Client identity (legal entity / contracting party / end-user) is modelled inconsistently. |
| L-02 | Proposal comply table, Team Profile, Checklist, Report, Closing deck | Names of a *different* company (similar spelling variants) appear where the client or landlord/supplier should be → leftover text from other engagements. |
| L-03 | Manload (Dec 2025) vs Proposal (Mar–Apr 2026) vs Timeline (hidden start cell 2025-04-01 but tasks in 2026) | Dates do not form one coherent sequence. |
| L-04 | Checklist | Annex sheet says audit dates "18–20 May 2026" while Clause sheet and plan say "23–24, 27 July 2026". |
| L-05 | Manload/Proposal/Kick-off/Report vs Checklist Scope | 13 departments vs "11 Departments". |
| L-06 | Manload vs Timeline vs Audit Plan | Internal audit 4 mandays (Manload C2) vs 3 audit days (Plan); Gap assessment 4 mandays vs 3–4 days across Timeline versions; Manload phase durations (calendar) vs Timeline phase durations (25/41/23/22 working days). |
| L-07 | Audit Plan | "3 Days Remote audit" in the table vs "three days of onsite visits" in the approach text; Closing deck says OFFSITE · Remote. |
| L-08 | Kick-off vs Manload | Kick-off lists "Basic Introduction ISO/IEC 27001:2022 Training" (not in Manload); title slide still says "PROJECT X"; Kick-off says "six distinct phases" while the plan has four. |
| L-09 | Team Profile vs Proposal/Org chart | Same person titled "Senior Consultant" in one and "Lead Auditor" in the other; Manload names only 3 of the 9 contacts listed in the Proposal. |
| L-10 | Proposal | "Safeguarding Data" section talks about penetration testing / dedicated pen-test VM (template text from another service). |
| L-11 | Report | Objective section begins "This ISMS Manual establishes…" (pasted from the manual). Mixed use of "Client"/"CLIENT"/company name. |
| L-12 | CAR workbook | Cover shows `#VALUE!`; title typo ("Correvtive"); "Source" and "Type" checkboxes left unticked although every CAR is an internal-audit corrective action; two checkbox glyph styles. |
| L-13 | Checklist dashboard vs Report vs CAR | Dashboard totals are NC-Minor 3 / OFI 7 (Clause 7: 3, Annex A5: 2, A8: 2) while the report lists 3 Minor NC + 8 OFI (clause 7.4 appears twice) and 11 CARs exist. The closing-deck row for Annex A 5.18 shows both "OFI" and "Minor" labels in its extracted text, while checklist/report treat it as a minor NC. Counts should be derived from one findings table. |
| L-16 | Checklist sheets | Result-code legend differs by sheet: Clause sheet uses C / OFI / N / M; Annex sheet header shows Y / P / N while its rows use C, O, Y and N in different columns. Needs one controlled vocabulary. |
| L-14 | Checklist "Expected evidence" vs Policy masters | Evidence codes written `PL-ISMS-XX` / `PC-ISMS-XX` / `FM-ISMS-XX` while the masters use `ISMS-PL-01`, `ISMS-PC-03`, `ISMS-FM-25` → two numbering conventions. |
| L-15 | Document status tables | Proposal revision table repeats identical rows (Rev 1 and 2 both "Initial Version"). |
