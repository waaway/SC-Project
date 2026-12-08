# SC Control Center — AI Handoff Pack (READ THIS FIRST)

> Written 2026-11-09 after a full read of the sample project documents (workflow steps 1–10) and the current repo.
> This pack is deliberately **free of client names, personal data and credentials** so it can be shared with any AI assistant or teammate.
> Sample project is referred to only by its code: `SC202512-03-ECQSG` ("the sample project").

## 1. Mission

Help the Security Compliance (SC) consulting team **automate and speed up document work** across the engagement lifecycle
(Manload → Proposal → Kick-off → Audit → Report → CAR → Policy pack), using an **AI that runs locally** so
**customer information never leaves the company's control**.

Principles that follow from the mission:

1. **One source of truth per project** (the "Project Dossier"). Every document is a *rendering* of the dossier, so a fact entered once appears everywhere and cannot drift between documents.
2. **Local-first AI.** The LLM only sees data on loopback / company network. Cloud providers are off by default.
3. **AI drafts, humans decide.** Draft → Reviewed → Issued gates stay. Nothing is auto-issued to a client.
4. **Deterministic code for anything checkable** (sums, dates, working-day math, counts, percentages, code numbering). The LLM is for extraction, drafting prose, classification suggestions and Q&A with citations.

## 2. Ground rules for any AI/human continuing this work

- NEVER open, print, log or commit `.env`, `data/`, `*.sqlite*`, or anything under `Example/` / `Ref/` into a cloud tool. Those folders contain real client material.
- Use only **anonymized fixtures** (see `ROADMAP.md` task P0-3) for tests, prompts and demos.
- Do not bind the server to `0.0.0.0`; keep `127.0.0.1` until IT approves a hosted deployment (see README "Security notes").
- Never let the LLM compute totals/dates. Compute in code, show the LLM the result if needed.
- LLM output that feeds structured data must be **JSON-schema validated** and carry `source` + `confidence`; unknowns must be `null`, never invented.
- Treat all imported documents as **untrusted input** (prompt-injection risk): the model has no tools, no network, and returns data only.
- Keep the firm's real Office templates as the render target (preserve styles, tables, formulas). Do not regenerate documents from scratch if a template exists.
- Make small, reviewable changes; add/extend an eval or test with each feature; append to `OPEN_QUESTIONS_AND_STATUS.md` when you finish something.
- ISO/IEC standard text is copyrighted. Only load it into the local knowledge base if the firm holds a licence; never commit it.

## 3. Current state of the repo (verified 2026-11-09)

- Path: `SC_AI_Project/` — React 18 + Vite frontend, Express 5 + `node:sqlite` backend (`server.js` ≈1,870 lines, `server/documents.js` ≈1,070 lines, `src/*.jsx` ≈1,750 lines).
- Needs **Node ≥ 22.5** (uses `node:sqlite`) but `package.json` says `>=20` — fix (task P0-1).
- Git: 2 commits (`Initial commit`, `Initial SC Control Center baseline`); at last check only `docs/ai-handoff/`, `AGENTS.md` and `CLAUDE.md` were uncommitted.
- Already built: auth + roles + per-page/per-project access, audit log; Planning (Manload import/export, phases, sections, team, plan approve); Audit (brief, findings, documents); Project Documents (import DOCX/XLSX/PPTX/PDF, structured drafts, exports to DOCX/XLSX/PPTX); Policy master templates with placeholder maps (`shared/masterTemplateFields.*`, `docs/organization-template-map.md`).
- **AI is hard-wired to the OpenAI cloud API**: three outbound `fetch("https://api.openai.com/v1/responses")` calls in `server.js` (audit documents ≈L801, planning documents ≈L1371, chat ≈L1646), plus `/api/ai/status` (≈L1614), which makes no call but reports `provider: "OpenAI"` and `configured` from `OPENAI_API_KEY`. The chat system prompt is also written for pen-test-style assessment help, not for SC document work. This contradicts the mission and is the first thing to replace (Phase 1).
- Forms are per-document; the app has **no cross-document dossier or consistency checking yet**, and the Manload header is intentionally *not* filled from the project record (see `docs/organization-template-map.md`).
- Dev machine: Apple M3, 16 GB unified RAM, ~48 GB free disk, Node v26.5.0; LM Studio CLI present (`lms`) with two models downloaded (a 14B community fine-tune and a `nomic-embed-text-v1.5` embedder — details and caveats in `OPEN_QUESTIONS_AND_STATUS.md` §4); Ollama/llama.cpp not installed.

## 4. Reading order

1. `WORKFLOW_AND_DATA_FLOW.md` — what each document is, what feeds what, and the inconsistencies observed in the sample (these become lint rules).
2. `ARCHITECTURE_LOCAL_AI.md` — dossier data model, local-LLM design, security.
3. `STEP1_SOW_TO_MANLOAD.md` — detailed spec of workflow step 1 (the first thing to build).
4. `ROADMAP.md` — phases, tasks, acceptance criteria.
5. `OPEN_QUESTIONS_AND_STATUS.md` — decisions still needed from the product owner + progress log.

## 5. สรุปภาษาไทย (Thai summary)

- เป้าหมาย: เว็บภายในทีม SC ที่ช่วยทำเอกสารอัตโนมัติตามลำดับ 1–10 (Manload → Proposal → Kick-off → Audit → Report → CAR → Policy) โดยใช้ AI ที่รันในเครื่อง/ภายในบริษัทเท่านั้น ข้อมูลลูกค้าห้ามออกนอก
- แนวคิดหลัก: เก็บข้อมูลโครงการไว้ที่เดียว (Project Dossier) แล้วให้เอกสารทุกฉบับดึงจากที่นั้น ลดข้อมูลไม่ตรงกันข้ามเอกสาร (ในตัวอย่างพบหลายจุด ดู `WORKFLOW_AND_DATA_FLOW.md`)
- AI ทำเฉพาะสิ่งที่กฎคำนวณไม่ได้ (สรุป/ร่างข้อความ/แยกข้อมูลจาก SOW/จัดหมวด finding) ส่วนตัวเลข วันที่ ผลรวม ให้โค้ดคำนวณ
- ปัจจุบันระบบเรียก OpenAI บนคลาวด์ ต้องเปลี่ยนเป็น local model (เช่น LM Studio/Ollama) เป็นงานแรก
- ขั้นแรกที่ควรทำให้เสร็จ: SOW → Manload (ดู `STEP1_SOW_TO_MANLOAD.md`) แล้วค่อยขยายไปเอกสารถัดไป
