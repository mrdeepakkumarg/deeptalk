/**
 * Adapter pattern for multi-provider chat.
 *
 *   ProviderAdapter (base)
 *   ├── OpenAICompatibleAdapter   → OpenAI, DeepSeek, Mistral, Groq, OpenRouter
 *   ├── AnthropicAdapter
 *   └── GeminiAdapter
 *
 * Every adapter exposes:
 *   sendMessage()   — full completion
 *   streamMessage() — token streaming with onToken / onReasoning callbacks
 *   listModels()    — catalog models (live where the API supports CORS)
 *   validateKey()   — format check + lightweight live check where possible
 */

import { getProvider } from "./catalog";

/* ------------------------------------------------------------------ */
/* Base                                                                */
/* ------------------------------------------------------------------ */

export class ProviderAdapter {
  constructor(provider) {
    this.provider = provider;
  }

  /** Format-level validation, shared by all adapters. */
  validateKeyFormat(key) {
    const trimmed = (key || "").trim();
    if (!trimmed) return { ok: false, reason: "Enter an API key." };
    if (this.provider.keyPattern && !this.provider.keyPattern.test(trimmed)) {
      return {
        ok: false,
        reason: `That doesn't look like a ${this.provider.name} key (expected ${this.provider.keyHint}).`,
      };
    }
    return { ok: true };
  }

  listModels() {
    return this.provider.models;
  }

  /* Implemented by subclasses */
  async sendMessage() {
    throw new Error("Not implemented");
  }
  async streamMessage() {
    throw new Error("Not implemented");
  }
  async validateKey(key) {
    return this.validateKeyFormat(key);
  }
}

/* ------------------------------------------------------------------ */
/* Shared SSE reader                                                   */
/* ------------------------------------------------------------------ */

async function readSSE(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop(); // keep the trailing partial line
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        onEvent(JSON.parse(payload));
      } catch {
        /* ignore malformed keep-alives */
      }
    }
  }
}

async function throwHttpError(res, providerName) {
  let detail = "";
  try {
    const body = await res.json();
    detail = body?.error?.message || body?.message || JSON.stringify(body);
  } catch {
    detail = await res.text().catch(() => "");
  }
  const friendly =
    res.status === 401 || res.status === 403
      ? `${providerName} rejected the API key. Check it in Settings.`
      : res.status === 429
      ? `${providerName} rate limit reached. Wait a moment and try again.`
      : `${providerName} error (${res.status}).`;
  const err = new Error(detail ? `${friendly} ${detail}` : friendly);
  err.status = res.status;
  throw err;
}

/* ------------------------------------------------------------------ */
/* OpenAI-compatible (OpenAI, DeepSeek, Mistral, Groq, OpenRouter)     */
/* ------------------------------------------------------------------ */

export class OpenAICompatibleAdapter extends ProviderAdapter {
  headers(apiKey) {
    const h = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };
    if (this.provider.id === "openrouter") {
      h["HTTP-Referer"] = "https://deeptalk.app";
      h["X-Title"] = "DeepTalk";
    }
    return h;
  }

  body(model, messages, stream) {
    return JSON.stringify({
      model,
      messages: messages.map(({ role, content }) => ({ role, content })),
      stream,
    });
  }

  async sendMessage({ model, messages, apiKey, signal }) {
    const res = await fetch(`${this.provider.baseURL}/chat/completions`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: this.body(model, messages, false),
      signal,
    });
    if (!res.ok) await throwHttpError(res, this.provider.name);
    const data = await res.json();
    return {
      content: data.choices?.[0]?.message?.content || "",
      usage: data.usage || null,
    };
  }

  async streamMessage({ model, messages, apiKey, signal, onToken, onReasoning }) {
    const res = await fetch(`${this.provider.baseURL}/chat/completions`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: this.body(model, messages, true),
      signal,
    });
    if (!res.ok) await throwHttpError(res, this.provider.name);

    let usage = null;
    let finishReason = null;
    await readSSE(res, (evt) => {
      const choice = evt.choices?.[0];
      if (choice?.delta?.reasoning_content) onReasoning?.(choice.delta.reasoning_content);
      if (choice?.delta?.content) onToken(choice.delta.content);
      if (choice?.finish_reason) finishReason = choice.finish_reason;
      if (evt.usage) usage = evt.usage;
    });
    return { usage, finishReason };
  }

  async validateKey(key) {
    const format = this.validateKeyFormat(key);
    if (!format.ok) return format;
    // Lightweight live check — some providers block browser CORS; treat
    // network failures as "format ok, unverified" rather than wrong.
    try {
      const res = await fetch(`${this.provider.baseURL}/models`, {
        headers: { Authorization: `Bearer ${key.trim()}` },
      });
      if (res.status === 401 || res.status === 403)
        return { ok: false, reason: `${this.provider.name} rejected this key.` };
      return { ok: true, verified: res.ok };
    } catch {
      return { ok: true, verified: false };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Anthropic                                                           */
/* ------------------------------------------------------------------ */

export class AnthropicAdapter extends ProviderAdapter {
  headers(apiKey) {
    return {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      // Required for direct browser → API calls (BYO-key apps)
      "anthropic-dangerous-direct-browser-access": "true",
    };
  }

  split(messages) {
    const system = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");
    const rest = messages
      .filter((m) => m.role !== "system")
      .map(({ role, content }) => ({ role, content }));
    return { system: system || undefined, messages: rest };
  }

  async sendMessage({ model, messages, apiKey, signal }) {
    const { system, messages: msgs } = this.split(messages);
    const res = await fetch(`${this.provider.baseURL}/v1/messages`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: JSON.stringify({ model, system, messages: msgs, max_tokens: 4096 }),
      signal,
    });
    if (!res.ok) await throwHttpError(res, this.provider.name);
    const data = await res.json();
    return {
      content: (data.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join(""),
      usage: data.usage
        ? { prompt_tokens: data.usage.input_tokens, completion_tokens: data.usage.output_tokens }
        : null,
    };
  }

  async streamMessage({ model, messages, apiKey, signal, onToken, onReasoning }) {
    const { system, messages: msgs } = this.split(messages);
    const res = await fetch(`${this.provider.baseURL}/v1/messages`, {
      method: "POST",
      headers: this.headers(apiKey),
      body: JSON.stringify({
        model,
        system,
        messages: msgs,
        max_tokens: 4096,
        stream: true,
      }),
      signal,
    });
    if (!res.ok) await throwHttpError(res, this.provider.name);

    let usage = null;
    let finishReason = null;
    await readSSE(res, (evt) => {
      if (evt.type === "content_block_delta") {
        if (evt.delta?.type === "text_delta") onToken(evt.delta.text);
        if (evt.delta?.type === "thinking_delta") onReasoning?.(evt.delta.thinking);
      }
      if (evt.type === "message_delta") {
        finishReason = evt.delta?.stop_reason || finishReason;
        if (evt.usage)
          usage = { completion_tokens: evt.usage.output_tokens };
      }
      if (evt.type === "message_start" && evt.message?.usage) {
        usage = { prompt_tokens: evt.message.usage.input_tokens };
      }
    });
    return { usage, finishReason };
  }

  async validateKey(key) {
    const format = this.validateKeyFormat(key);
    if (!format.ok) return format;
    try {
      const res = await fetch(`${this.provider.baseURL}/v1/models`, {
        headers: this.headers(key.trim()),
      });
      if (res.status === 401 || res.status === 403)
        return { ok: false, reason: "Anthropic rejected this key." };
      return { ok: true, verified: res.ok };
    } catch {
      return { ok: true, verified: false };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Google Gemini                                                       */
/* ------------------------------------------------------------------ */

export class GeminiAdapter extends ProviderAdapter {
  toContents(messages) {
    const system = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n\n");
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
    return {
      contents,
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
    };
  }

  async sendMessage({ model, messages, apiKey, signal }) {
    const res = await fetch(
      `${this.provider.baseURL}/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(this.toContents(messages)),
        signal,
      }
    );
    if (!res.ok) await throwHttpError(res, this.provider.name);
    const data = await res.json();
    return {
      content:
        data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "",
      usage: data.usageMetadata
        ? {
            prompt_tokens: data.usageMetadata.promptTokenCount,
            completion_tokens: data.usageMetadata.candidatesTokenCount,
          }
        : null,
    };
  }

  async streamMessage({ model, messages, apiKey, signal, onToken }) {
    const res = await fetch(
      `${this.provider.baseURL}/models/${model}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(this.toContents(messages)),
        signal,
      }
    );
    if (!res.ok) await throwHttpError(res, this.provider.name);

    let usage = null;
    await readSSE(res, (evt) => {
      const text = evt.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("");
      if (text) onToken(text);
      if (evt.usageMetadata)
        usage = {
          prompt_tokens: evt.usageMetadata.promptTokenCount,
          completion_tokens: evt.usageMetadata.candidatesTokenCount,
        };
    });
    return { usage, finishReason: null };
  }

  async validateKey(key) {
    const format = this.validateKeyFormat(key);
    if (!format.ok) return format;
    try {
      const res = await fetch(`${this.provider.baseURL}/models`, {
        headers: { "x-goog-api-key": key.trim() },
      });
      if (res.status === 400 || res.status === 401 || res.status === 403)
        return { ok: false, reason: "Google rejected this key." };
      return { ok: true, verified: res.ok };
    } catch {
      return { ok: true, verified: false };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

const cache = new Map();

export function getAdapter(providerId) {
  if (cache.has(providerId)) return cache.get(providerId);
  const provider = getProvider(providerId);
  if (!provider) throw new Error(`Unknown provider: ${providerId}`);

  let adapter;
  switch (provider.kind) {
    case "anthropic":
      adapter = new AnthropicAdapter(provider);
      break;
    case "gemini":
      adapter = new GeminiAdapter(provider);
      break;
    default:
      adapter = new OpenAICompatibleAdapter(provider);
  }
  cache.set(providerId, adapter);
  return adapter;
}
