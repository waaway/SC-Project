const DEFAULT_BASE_URL = "http://127.0.0.1:1234";
const DEFAULT_CHAT_MODEL = "qwen3.5-9b";
const DEFAULT_EMBED_MODEL = "text-embedding-bge-m3";
const DEFAULT_TIMEOUT_MS = 120_000;

function isLoopbackHostname(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || host === "0:0:0:0:0:0:0:1" || /^127(?:\.\d{1,3}){3}$/.test(host);
}

export function resolveLLMConfig(env = process.env) {
  const provider = String(env.LLM_PROVIDER || "local").trim().toLowerCase();
  const baseUrl = String(env.LLM_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, "").replace(/\/v1$/i, "");
  const model = String(env.LLM_MODEL || DEFAULT_CHAT_MODEL).trim();
  const embeddingModel = String(env.LLM_EMBED_MODEL || DEFAULT_EMBED_MODEL).trim();
  const timeoutMs = Math.max(1_000, Number(env.LLM_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS);
  return { provider, baseUrl, model, embeddingModel, timeoutMs };
}

export function assertLocalLLMUrl(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("LLM_BASE_URL must be a valid URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("LLM_BASE_URL must use HTTP or HTTPS");
  }
  if (!isLoopbackHostname(parsed.hostname)) {
    throw new Error("Remote AI endpoints are disabled. LLM_BASE_URL must resolve to loopback.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Credentials must not be embedded in LLM_BASE_URL");
  }
  return parsed;
}

function endpoint(baseUrl, path) {
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

async function requestJson(url, body, { fetchImpl, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload?.error?.message || payload?.message || `HTTP ${response.status}`;
      throw new Error(`Local AI request failed: ${detail}`);
    }
    return payload;
  } catch (error) {
    if (error?.name === "AbortError" || error?.name === "TimeoutError") {
      throw new Error(`Local AI request timed out after ${Math.round(timeoutMs / 1000)} seconds. The model may still be processing a large Proposal. Please retry.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function llmStatus({ env = process.env, fetchImpl = fetch } = {}) {
  const config = resolveLLMConfig(env);
  if (config.provider !== "local") {
    return { provider: config.provider, configured: false, reachable: false, loopbackOnly: false, model: config.model || null, embeddingModel: config.embeddingModel || null, reason: "Only the local provider is enabled in this gateway." };
  }
  try {
    assertLocalLLMUrl(config.baseUrl);
  } catch (error) {
    return { provider: "local", configured: false, reachable: false, loopbackOnly: false, model: config.model || null, embeddingModel: config.embeddingModel || null, reason: error.message };
  }
  let reachable = false;
  let models = [];
  let reason = null;
  try {
    const response = await fetchImpl(endpoint(config.baseUrl, "/v1/models"), { method: "GET", signal: AbortSignal.timeout(3_000) });
    reachable = response.ok;
    if (reachable) {
      const payload = await response.json().catch(() => ({}));
      models = Array.isArray(payload.data) ? payload.data.map((item) => item.id).filter(Boolean) : [];
    } else {
      reason = `LM Studio returned HTTP ${response.status}`;
    }
  } catch (error) {
    reason = error.name === "TimeoutError" ? "Local model server timed out" : "Local model server is not reachable";
  }
  const modelLoaded = Boolean(config.model && models.includes(config.model));
  const embeddingLoaded = Boolean(config.embeddingModel && models.includes(config.embeddingModel));
  return { provider: "local", configured: modelLoaded, modelConfigured: Boolean(config.model), modelLoaded, embeddingConfigured: Boolean(config.embeddingModel), embeddingLoaded, reachable, loopbackOnly: true, baseUrl: config.baseUrl, model: config.model || null, embeddingModel: config.embeddingModel || null, availableModels: models, reason };
}

export async function chat({ messages, system, model, temperature = 0.2, maxTokens = 2_000, timeoutMs, env = process.env, fetchImpl = fetch } = {}) {
  const config = resolveLLMConfig(env);
  if (config.provider !== "local") throw new Error("Only the local AI provider is enabled");
  assertLocalLLMUrl(config.baseUrl);
  const selectedModel = String(model || config.model).trim();
  if (!selectedModel) throw new Error("LLM_MODEL is not configured");
  const normalizedMessages = Array.isArray(messages) ? messages.filter((message) => message && ["user", "assistant"].includes(message.role) && typeof message.content === "string" && message.content.trim()) : [];
  if (!normalizedMessages.length) throw new Error("At least one chat message is required");
  const conversation = normalizedMessages.map((message) => `${message.role === "assistant" ? "Assistant" : "User"}: ${message.content}`).join("\n\n") + "\n\nAssistant:";
  const payload = await requestJson(endpoint(config.baseUrl, "/api/v1/chat"), {
    model: selectedModel,
    system_prompt: system || undefined,
    input: conversation,
    temperature,
    max_output_tokens: maxTokens,
    reasoning: "off",
    store: false,
  }, { fetchImpl, timeoutMs: Math.max(1_000, Number(timeoutMs) || config.timeoutMs) });
  const content = Array.isArray(payload.output) ? payload.output.filter((item) => item?.type === "message" && typeof item.content === "string").map((item) => item.content).join("\n").trim() : "";
  if (!content) throw new Error("Local AI returned no final message. Check the model response and output-token limit.");
  return { text: content, model: payload.model_instance_id || selectedModel, usage: payload.stats || null };
}

export async function embed({ texts, model, env = process.env, fetchImpl = fetch } = {}) {
  const config = resolveLLMConfig(env);
  if (config.provider !== "local") throw new Error("Only the local AI provider is enabled");
  assertLocalLLMUrl(config.baseUrl);
  const selectedModel = String(model || config.embeddingModel).trim();
  if (!selectedModel) throw new Error("LLM_EMBED_MODEL is not configured");
  if (!Array.isArray(texts) || texts.length === 0 || texts.some((item) => typeof item !== "string" || !item.trim())) {
    throw new Error("texts must be a non-empty array of non-empty strings");
  }
  const payload = await requestJson(endpoint(config.baseUrl, "/v1/embeddings"), { model: selectedModel, input: texts }, { fetchImpl, timeoutMs: config.timeoutMs });
  const vectors = Array.isArray(payload.data) ? payload.data.map((item) => item.embedding) : [];
  if (vectors.length !== texts.length || vectors.some((vector) => !Array.isArray(vector))) {
    throw new Error("Local AI returned an invalid embedding response");
  }
  return { vectors, model: payload.model || selectedModel, usage: payload.usage || null };
}
