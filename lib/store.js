"use client";

import { create } from "zustand";
import * as db from "./db";
import { encryptSecret, decryptSecret } from "./crypto";
import { getAdapter } from "./providers/adapters";
import { getModel, COST_PER_MTOK } from "./providers/catalog";

const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

const SYSTEM_PROMPT =
  "You are a helpful assistant inside DeepTalk. Answer in well-structured Markdown when it helps readability.";

/** ~4 chars per token — good enough for the usage tracker. */
export const estimateTokens = (text) => Math.ceil((text || "").length / 4);

function emptyConversation() {
  const now = Date.now();
  return {
    id: uid(),
    title: "New chat",
    pinned: false,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export const useStore = create((set, get) => ({
  /* ----------------------------- state ----------------------------- */
  hydrated: false,
  settings: { onboarded: false, providerId: null, modelId: null, theme: "dark" },
  conversations: [],
  activeId: null,
  sidebarOpen: false,
  settingsOpen: false,
  searchQuery: "",
  generating: false,
  thinking: false,
  error: null,
  _abort: null,

  /* --------------------------- hydration --------------------------- */
  async hydrate() {
    if (get().hydrated) return;
    const [settings, conversations] = await Promise.all([
      db.kvGet("settings"),
      db.getAllConversations(),
    ]);
    const merged = { ...get().settings, ...(settings || {}) };
    document.documentElement.classList.toggle("light", merged.theme === "light");
    document.documentElement.classList.toggle("dark", merged.theme !== "light");
    set({
      hydrated: true,
      settings: merged,
      conversations: conversations.sort((a, b) => b.updatedAt - a.updatedAt),
    });
  },

  async saveSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    await db.kvSet("settings", settings);
  },

  async setTheme(theme) {
    document.documentElement.classList.toggle("light", theme === "light");
    document.documentElement.classList.toggle("dark", theme !== "light");
    await get().saveSettings({ theme });
  },

  /* ----------------------------- keys ------------------------------ */
  async saveApiKey(providerId, plainKey) {
    const box = await encryptSecret(plainKey.trim());
    await db.kvSet(`apikey:${providerId}`, box);
  },

  async getApiKey(providerId) {
    const box = await db.kvGet(`apikey:${providerId}`);
    return decryptSecret(box);
  },

  async hasApiKey(providerId) {
    return Boolean(await db.kvGet(`apikey:${providerId}`));
  },

  /* ------------------------- conversations ------------------------- */
  activeConversation() {
    const { conversations, activeId } = get();
    return conversations.find((c) => c.id === activeId) || null;
  },

  newChat() {
    set({ activeId: null, sidebarOpen: false, error: null });
  },

  setActive(id) {
    set({ activeId: id, sidebarOpen: false, error: null });
  },

  async _upsert(convo) {
    convo.updatedAt = Date.now();
    const rest = get().conversations.filter((c) => c.id !== convo.id);
    set({ conversations: [convo, ...rest] });
    await db.saveConversation(convo);
    return convo;
  },

  async renameChat(id, title) {
    const c = get().conversations.find((x) => x.id === id);
    if (!c) return;
    await get()._upsert({ ...c, title: title.trim() || c.title });
  },

  async togglePin(id) {
    const c = get().conversations.find((x) => x.id === id);
    if (!c) return;
    await get()._upsert({ ...c, pinned: !c.pinned });
  },

  async deleteChat(id) {
    set({
      conversations: get().conversations.filter((c) => c.id !== id),
      activeId: get().activeId === id ? null : get().activeId,
    });
    await db.deleteConversation(id);
  },

  async deleteAllChats() {
    set({ conversations: [], activeId: null });
    await db.clearConversations();
  },

  /* --------------------------- generation -------------------------- */
  stopGeneration() {
    get()._abort?.abort();
  },

  /**
   * Core engine. mode: "send" | "regenerate" | "continue".
   * For "send", pass `text` (and optional attachments summary).
   */
  async generate({ mode = "send", text = "", editIndex = null } = {}) {
    const state = get();
    if (state.generating) return;

    const { providerId, modelId } = state.settings;
    const model = getModel(providerId, modelId);
    if (!model) {
      set({ error: "Pick a provider and model in Settings before chatting." });
      return;
    }

    const apiKey = await state.getApiKey(providerId);
    if (!apiKey) {
      set({ error: "No API key saved for this provider. Add one in Settings." });
      return;
    }

    /* ---- build / mutate the conversation ---- */
    let convo = state.activeConversation();
    if (!convo) {
      convo = emptyConversation();
      set({ activeId: convo.id });
    }
    convo = { ...convo, messages: [...convo.messages] };

    if (mode === "send") {
      if (editIndex != null) convo.messages = convo.messages.slice(0, editIndex);
      convo.messages.push({
        id: uid(),
        role: "user",
        content: text,
        createdAt: Date.now(),
      });
      if (convo.messages.filter((m) => m.role === "user").length === 1) {
        convo.title = text.slice(0, 48) + (text.length > 48 ? "…" : "");
      }
    } else if (mode === "regenerate") {
      while (convo.messages.at(-1)?.role === "assistant") convo.messages.pop();
    }
    // "continue" keeps the trailing assistant message and extends it.

    const continuing =
      mode === "continue" && convo.messages.at(-1)?.role === "assistant";

    /* ---- assistant placeholder ---- */
    const assistant = continuing
      ? { ...convo.messages.pop() }
      : {
          id: uid(),
          role: "assistant",
          content: "",
          reasoning: "",
          model: model.name,
          provider: providerId,
          createdAt: Date.now(),
        };
    convo.messages.push(assistant);
    await get()._upsert(convo);

    /* ---- wire context for the API ---- */
    const apiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...convo.messages
        .filter((m) => m.content || m.role === "user")
        .map(({ role, content }) => ({ role, content })),
    ];
    if (continuing) {
      apiMessages.push({
        role: "user",
        content: "Continue exactly where your previous answer stopped. Do not repeat anything.",
      });
    }

    const abort = new AbortController();
    set({
      generating: true,
      thinking: Boolean(model.reasoning),
      error: null,
      _abort: abort,
    });

    const flush = (() => {
      let pending = false;
      return () => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          const fresh = get().conversations.find((c) => c.id === convo.id);
          if (!fresh) return;
          const msgs = [...fresh.messages];
          msgs[msgs.length - 1] = { ...assistant };
          set({
            conversations: get().conversations.map((c) =>
              c.id === convo.id ? { ...fresh, messages: msgs } : c
            ),
          });
        });
      };
    })();

    try {
      const adapter = getAdapter(providerId);
      const result = await adapter.streamMessage({
        model: modelId,
        messages: apiMessages,
        apiKey,
        signal: abort.signal,
        onReasoning: (chunk) => {
          assistant.reasoning = (assistant.reasoning || "") + chunk;
          flush();
        },
        onToken: (chunk) => {
          if (get().thinking) set({ thinking: false });
          assistant.content += chunk;
          flush();
        },
      });

      assistant.finishReason = result?.finishReason || null;
      assistant.usage =
        result?.usage || {
          prompt_tokens: estimateTokens(apiMessages.map((m) => m.content).join(" ")),
          completion_tokens: estimateTokens(assistant.content),
        };
      assistant.costTier = model.cost;
    } catch (err) {
      if (err.name === "AbortError") {
        assistant.stopped = true;
      } else {
        const msg =
          err.message?.includes("Failed to fetch")
            ? `Couldn't reach ${providerId}. This provider may block direct browser requests (CORS) — try OpenAI, Anthropic, Groq, Gemini or OpenRouter, or check your network.`
            : err.message || "Something went wrong.";
        set({ error: msg });
        if (!assistant.content && !continuing) {
          convo.messages.pop(); // drop the empty bubble
        }
      }
    } finally {
      set({ generating: false, thinking: false, _abort: null });
      const fresh = get().conversations.find((c) => c.id === convo.id);
      if (fresh) {
        const msgs = [...fresh.messages];
        if (msgs.at(-1)?.role === "assistant") msgs[msgs.length - 1] = { ...assistant };
        await get()._upsert({ ...fresh, messages: msgs });
      }
    }
  },

  /* ----------------------------- stats ----------------------------- */
  usageStats() {
    let tokens = 0;
    let cost = 0;
    for (const c of get().conversations) {
      for (const m of c.messages) {
        if (m.usage) {
          const t = (m.usage.prompt_tokens || 0) + (m.usage.completion_tokens || 0);
          tokens += t;
          cost += (t / 1_000_000) * (COST_PER_MTOK[m.costTier] || 1);
        }
      }
    }
    return { tokens, cost };
  },
}));
