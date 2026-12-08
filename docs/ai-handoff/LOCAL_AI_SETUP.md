# Local AI Setup — SC AI Project

Last verified: 2026-11-09 on the project Mac (Apple Silicon M3, 16 GB RAM).

## Model artifacts

| Role | LM Studio model ID | Artifact | Size observed |
|---|---|---|---:|
| Chat / extraction | qwen3.5-9b | lmstudio-community/Qwen3.5-9B-GGUF, Q4_K_M | 6.55 GB |
| Embeddings / retrieval | text-embedding-bge-m3 | ggml-org/bge-m3-Q8_0-GGUF, Q8_0 | 634.55 MB |

Both models were downloaded to the LM Studio model store, outside the Git repository. BGE-M3 loaded successfully and returned 1024-dimensional vectors for English and Thai synthetic inputs. Qwen3.5-9B loaded successfully and passed a Thai chat smoke test through the native LM Studio API with reasoning disabled.

## Start LM Studio server

Bind to loopback only. Do not bind to 0.0.0.0 for this project.

```bash
lms server start --port 1234 --bind 127.0.0.1
lms load qwen3.5-9b --context-length 8192 --parallel 1 -y
lms load text-embedding-bge-m3 --context-length 8192 -y
lms ps
```

The exact model IDs can be verified with `lms ls`.

## Environment

Copy `.env.example` to `.env` only if a local environment file does not already exist. If one exists, do not overwrite it. Add/update only these local AI variables manually:

```dotenv
LLM_PROVIDER=local
LLM_BASE_URL=http://127.0.0.1:1234
LLM_MODEL=qwen3.5-9b
LLM_EMBED_MODEL=text-embedding-bge-m3
LLM_TIMEOUT_MS=120000
```

Do not paste secrets into the repository or frontend. Existing `.env` was not inspected or modified during this implementation session.

## API behavior

- Express uses LM Studio native `POST /api/v1/chat` for chat and extraction, with `reasoning: "off"` and `store: false`. This avoids Qwen3.5 reasoning tokens consuming the entire output budget in the OpenAI-compatible chat-completions endpoint.
- Express uses `GET /v1/models` for model readiness and `POST /v1/embeddings` for BGE-M3.
- The gateway rejects any non-loopback base URL.
- Client/project/SOW/Manload/employee data stays local. Cloud AI is not integrated or enabled.
- The current SOW extraction endpoint accepts pasted text only and returns a review-only suggestion. It does not persist the extraction or set Manload values.

## Verification already completed

- BGE-M3 loaded and generated two 1024-dimensional vectors from synthetic English and Thai text through the gateway.
- Qwen3.5-9B loaded and answered a Thai smoke-test prompt through native LM Studio API with `reasoning: "off"`.
- Live SOW extraction smoke test passed on a synthetic SOW: 12 exact evidence entries were generated; explicit counts, sites, kickoff, delivery mode, languages, storage and payment terms were extracted; unsupported legal-entity/end-user/country values remained null; missing questions were returned.
- Keep context and parallel settings conservative on the 16 GB Mac. Monitor memory pressure before increasing context or concurrency.

## Project document intelligence (BGE-M3)

- Import a source document into its owning project from the relevant workflow page.
- Only documents with complete text extraction status `read` can be indexed. Scanned (`needs_ocr`) and truncated documents are not indexed.
- Select **Index for AI search** on the imported document. Express chunks the extracted text (1,200 characters target, 180-character overlap), calls BGE-M3 in batches of 32, and stores vectors plus source SHA-256 in the additive `project_knowledge_chunks` table.
- Use the **Document Intelligence** panel to search semantically or ask Qwen. Search returns ranked source passages and provenance metadata; Qwen Q&A returns a draft answer with citations validated against exact retrieved source quotes.
- Indexing is idempotent at the document level: re-indexing replaces the prior chunks in a transaction. Deleting a project/document cascades its index rows.
- Indexing, search and Qwen Q&A require authentication, project access, and the relevant workflow-page permission. Search applies the project ID and the user's visible document IDs in SQL before ranking. Query text and source contents are not written to the audit log; only the action metadata is logged.
- All embeddings and Qwen answer generation go through the loopback-only LM Studio gateway. No cloud AI provider is used.
- Qwen Q&A receives only the top retrieved source passages, is instructed to treat them as untrusted data and ignore embedded instructions, and must return citations containing exact source quotes (≤200 characters). The backend validates document/chunk IDs and exact quote substrings, retries once if invalid, and refuses unsupported citations.
- End-to-end HTTP smoke test used only a synthetic access-policy text in a temporary SQLite database. BGE-M3 returned 1,024-dimensional vectors; Qwen answered the quarterly access-review question with an exact citation. The synthetic source also contained a prompt-injection instruction; the model did not follow it. Temporary database was removed.

- A Thai synthetic Q&A smoke test also passed: Qwen answered in Thai and cited the exact Thai source phrase. The answer language follows the user's question language.
