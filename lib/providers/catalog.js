/**
 * Provider & model catalog.
 * Single source of truth used by onboarding, settings and the adapter layer.
 *
 * speed / cost: 1 (low) → 3 (high), rendered as indicators in the UI.
 * kind: which adapter handles the provider.
 */

export const PROVIDERS = [
  {
    id: "openai",
    name: "OpenAI",
    mark: "O",
    color: "#10A37F",
    description: "GPT-4o, GPT-4.1 and the o-series reasoning models.",
    kind: "openai-compatible",
    baseURL: "https://api.openai.com/v1",
    keyHint: "sk-...",
    keyPattern: /^sk-[A-Za-z0-9_-]{20,}$/,
    docsUrl: "https://platform.openai.com/api-keys",
    models: [
      { id: "gpt-4o", name: "GPT-4o", context: "128K", speed: 2, cost: 2 },
      { id: "gpt-4o-mini", name: "GPT-4o Mini", context: "128K", speed: 3, cost: 1 },
      { id: "gpt-4.1", name: "GPT-4.1", context: "1M", speed: 2, cost: 2 },
      { id: "gpt-4.1-mini", name: "GPT-4.1 Mini", context: "1M", speed: 3, cost: 1 },
      { id: "o3", name: "o3", context: "200K", speed: 1, cost: 3, reasoning: true },
      { id: "o4-mini", name: "o4-mini", context: "200K", speed: 2, cost: 2, reasoning: true },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    mark: "A",
    color: "#D97757",
    description: "The Claude family — strong reasoning, writing and code.",
    kind: "anthropic",
    baseURL: "https://api.anthropic.com",
    keyHint: "sk-ant-...",
    keyPattern: /^sk-ant-[A-Za-z0-9_-]{20,}$/,
    docsUrl: "https://console.anthropic.com/settings/keys",
    models: [
      { id: "claude-opus-4-5", name: "Claude Opus 4.5", context: "200K", speed: 1, cost: 3, reasoning: true },
      { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", context: "200K", speed: 2, cost: 2 },
      { id: "claude-3-5-haiku-latest", name: "Claude Haiku", context: "200K", speed: 3, cost: 1 },
    ],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    mark: "D",
    color: "#4D6BFE",
    description: "Frontier-quality chat and reasoning at very low cost.",
    kind: "openai-compatible",
    baseURL: "https://api.deepseek.com/v1",
    keyHint: "sk-...",
    keyPattern: /^sk-[A-Za-z0-9_-]{16,}$/,
    docsUrl: "https://platform.deepseek.com/api_keys",
    models: [
      { id: "deepseek-chat", name: "DeepSeek V4 Pro", context: "128K", speed: 3, cost: 1 },
      { id: "deepseek-reasoner", name: "DeepSeek Reasoner", context: "128K", speed: 1, cost: 1, reasoning: true },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    mark: "G",
    color: "#1A73E8",
    description: "Google's multimodal models with huge context windows.",
    kind: "gemini",
    baseURL: "https://generativelanguage.googleapis.com/v1beta",
    keyHint: "AIza...",
    keyPattern: /^AIza[A-Za-z0-9_-]{30,}$/,
    docsUrl: "https://aistudio.google.com/app/apikey",
    models: [
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", context: "1M", speed: 2, cost: 2, reasoning: true },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", context: "1M", speed: 3, cost: 1 },
    ],
  },
  {
    id: "mistral",
    name: "Mistral",
    mark: "M",
    color: "#FA520F",
    description: "Efficient open-weight models from Europe.",
    kind: "openai-compatible",
    baseURL: "https://api.mistral.ai/v1",
    keyHint: "32+ characters",
    keyPattern: /^[A-Za-z0-9_-]{24,}$/,
    docsUrl: "https://console.mistral.ai/api-keys",
    models: [
      { id: "mistral-large-latest", name: "Mistral Large", context: "128K", speed: 2, cost: 2 },
      { id: "mistral-small-latest", name: "Mistral Small", context: "32K", speed: 3, cost: 1 },
    ],
  },
  {
    id: "groq",
    name: "Groq",
    mark: "Q",
    color: "#F55036",
    description: "Open models served on LPUs — the fastest tokens anywhere.",
    kind: "openai-compatible",
    baseURL: "https://api.groq.com/openai/v1",
    keyHint: "gsk_...",
    keyPattern: /^gsk_[A-Za-z0-9]{20,}$/,
    docsUrl: "https://console.groq.com/keys",
    models: [
      { id: "meta-llama/llama-4-scout-17b-16e-instruct", name: "Llama 4 Scout", context: "128K", speed: 3, cost: 1 },
      { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", context: "128K", speed: 3, cost: 1 },
      { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B", context: "32K", speed: 3, cost: 1 },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    mark: "R",
    color: "#8B5CF6",
    description: "One key, hundreds of models from every major lab.",
    kind: "openai-compatible",
    baseURL: "https://openrouter.ai/api/v1",
    keyHint: "sk-or-...",
    keyPattern: /^sk-or-[A-Za-z0-9_-]{20,}$/,
    docsUrl: "https://openrouter.ai/keys",
    models: [
      { id: "openai/gpt-4o", name: "GPT-4o", context: "128K", speed: 2, cost: 2 },
      { id: "anthropic/claude-sonnet-4.5", name: "Claude Sonnet 4.5", context: "200K", speed: 2, cost: 2 },
      { id: "deepseek/deepseek-chat", name: "DeepSeek Chat", context: "128K", speed: 3, cost: 1 },
      { id: "meta-llama/llama-4-scout", name: "Llama 4 Scout", context: "128K", speed: 3, cost: 1 },
    ],
  },
];

export function getProvider(id) {
  return PROVIDERS.find((p) => p.id === id) || null;
}

export function getModel(providerId, modelId) {
  const p = getProvider(providerId);
  return p?.models.find((m) => m.id === modelId) || null;
}

/** Rough cost-per-million-token estimates (USD, input/output blended) for the tracker. */
export const COST_PER_MTOK = {
  1: 0.4, // budget tier
  2: 5, // mid tier
  3: 25, // frontier tier
};
