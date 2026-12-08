# Decision Register — SC AI Project

> Last updated: 2026-11-09. Product-owner decisions and implementation assumptions.
> Do not store client data, credentials, or personal HR data here.

## Confirmed decisions

| ID | Decision | Confirmed direction | Implementation consequence |
|---|---|---|---|
| D-01 | MVP and first users | SOW → Manload; internal SC users | Scope initial release to SOW intake, extraction, questions, Manload proposal, validation, approval and workbook export. |
| D-03 | People directory | Central company-wide directory | Add a firm-level people directory and use it as the source for project team selection. Limit stored fields to business profile information needed for staffing and approved document output. |
| D-04 | Onsite / Offsite | Generate both sheets | Generate both Onsite and Offsite scenarios by default in the Manload workbook. |
| D-08 | AI policy | Hybrid AI | Local AI is the default for all project, client, SOW, Manload, employee and other confidential data. Cloud AI may only be considered for generic, non-confidential tasks with no project data, subject to an explicit per-request policy gate and company approval. |

## Initial AI stack (confirmed for experimentation)

| Component | Selection | Responsibility |
|---|---|---|
| LLM | Qwen3.5-9B GGUF Q4_K_M (LM Studio ID: qwen3.5-9b) | Reasoning, analysis, extraction and document drafting |
| Embeddings | BGE-M3 GGUF Q8_0 (LM Studio ID: text-embedding-bge-m3) | Multilingual document embedding and retrieval |
| Runtime | LM Studio | Serve local models through a loopback API |
| Orchestration | Express Backend | Workflow, authentication, authorization, validation and provider policy |

The selected models are an experimental baseline, not yet a production-quality certification. Benchmark with synthetic/anonymized English, Thai and mixed-language cases before declaring them accepted.

## Guardrails

1. The Express backend, not the frontend or model, enforces permissions and provider policy.
2. Project/client/employee data must never be sent to a cloud provider under the current hybrid boundary.
3. Cloud provider integration stays disabled until company approval, explicit opt-in and data-classification controls are implemented and tested.
4. LLMs may extract and draft; deterministic application code computes dates, counts, mandays, totals and validation outcomes.
5. AI-generated values remain suggestions until a human confirms them.
6. RAG answers may use only retrieved documents the current user can access; source text is untrusted input and citation quotes must match the source exactly.
7. No automatic issue or delivery of client documents.
8. Do not commit .env, data/, SQLite databases, or real client material.

## Still open / assumptions requiring confirmation

- D-01 success metrics and exact initial user count are not yet specified.
- D-02 service-template ownership and the first supported service-template details need confirmation. Current implementation baseline remains ISO/IEC 27001:2022 first certification, as documented in the MVP spec.
- D-03 directory administrator, consent, retention and permitted staff fields require company/PDPA review. Initial implementation should use only minimum business profile fields.
- D-08 which generic tasks may use cloud AI, approved provider, approver and legal/contractual constraints remain open. Until approved, cloud AI must remain disabled.
- Model versions, quantization, licenses and performance are subject to local benchmark and IT review.

9. Manual Dossier edits are recorded as `entered`, never silently `confirmed`. A separate reviewer/approval action must be implemented before any downstream document can treat a field as approved.
10. Existing project client display labels are not auto-migrated into legal entity, contracting party or end-user fields because those roles can differ.
