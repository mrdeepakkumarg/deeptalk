# DeepTalk

A premium, bring-your-own-key AI chat application. Connect OpenAI, Anthropic, DeepSeek, Google Gemini, Mistral, Groq or OpenRouter with your own API key and chat with any of their models from a single interface.

Built with Next.js (App Router), React 19, Tailwind CSS, Zustand, Framer Motion and plain JavaScript.

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start
```

No server or environment variables are required. All data — settings, chats and encrypted API keys — lives in the browser (IndexedDB, with a localStorage fallback).

## Folder structure

```
deeptalk/
├── app/
│   ├── layout.js                 # Root layout, Inter font, metadata
│   ├── page.js                   # Routes between onboarding and chat
│   └── globals.css               # Design tokens, themes, prose + code styles
├── components/
│   ├── shared.jsx                # Logo, provider marks, meters, modal
│   ├── onboarding/
│   │   └── OnboardingWizard.jsx  # 4-step first-launch flow
│   └── chat/
│       ├── ChatShell.jsx         # Layout, drawer, keyboard shortcuts
│       ├── Sidebar.jsx           # History (grouped by date), search, pin/rename
│       ├── TopBar.jsx            # Provider/model badge, status, usage, theme
│       ├── ChatArea.jsx          # Empty state, message list, error banner
│       ├── Message.jsx           # Bubbles, reasoning panel, actions
│       ├── Markdown.jsx          # GFM + syntax highlighting + copy button
│       ├── Composer.jsx          # Auto-expanding input, attachments
│       └── SettingsModal.jsx     # Provider/model/key/theme/export/delete
└── lib/
    ├── store.js                  # Zustand store + streaming chat engine
    ├── db.js                     # IndexedDB wrapper (localStorage fallback)
    ├── crypto.js                 # AES-GCM encryption for stored API keys
    ├── utils.js                  # Grouping, exports, templates, clipboard
    └── providers/
        ├── catalog.js            # Provider + model catalog (source of truth)
        └── adapters.js           # Adapter pattern (see below)
```

## Adapter layer

```
ProviderAdapter            sendMessage / streamMessage / listModels / validateKey
├── OpenAICompatibleAdapter   → OpenAI, DeepSeek, Mistral, Groq, OpenRouter
├── AnthropicAdapter          → Claude (Messages API, browser-access header)
└── GeminiAdapter             → Gemini (generateContent / streamGenerateContent)
```

All adapters stream via `fetch` + SSE parsing with `AbortController` support (Stop button). Reasoning models surface a live "Thinking…" state — DeepSeek Reasoner's `reasoning_content` and Claude's `thinking_delta` are shown in a collapsible Reasoning panel.

## Data model (IndexedDB `deeptalk`)

| Store           | Key                | Value                                              |
| --------------- | ------------------ | -------------------------------------------------- |
| `kv`            | `settings`         | `{ onboarded, providerId, modelId, theme }`        |
| `kv`            | `apikey:<provider>`| `{ iv, data }` — AES-GCM ciphertext                |
| `kv`            | `device-key-v1`    | Non-extractable `CryptoKey`                        |
| `conversations` | `id`               | `{ id, title, pinned, createdAt, updatedAt, messages[] }` |

Message: `{ id, role, content, reasoning?, model?, provider?, usage?, finishReason?, stopped?, createdAt }`

## Security notes

- API keys are encrypted at rest with AES-GCM via Web Crypto; the device key is stored non-extractable in IndexedDB. This protects against casual inspection of storage, not against an attacker who fully controls the same browser profile — an honest limitation of any pure client-side app.
- Keys are sent only in direct requests to the selected provider's API; there is no middleman server.
- Markdown is rendered with `react-markdown` without `rehype-raw`, so raw HTML in model output is escaped (XSS-safe by construction).
- 429 responses surface a friendly rate-limit message; retries are left to the user.

Note on CORS: OpenAI, Anthropic, Groq, Gemini and OpenRouter accept direct browser requests. Some providers (e.g. Mistral, DeepSeek) may block browser CORS; the UI explains this if a request can't be made. For full coverage you can later add a thin `/api/proxy` route — the adapter layer needs only a `baseURL` change.

## Features

Onboarding wizard · streaming responses · stop / regenerate / continue · edit & resend prompts · copy responses · reasoning indicator · markdown with tables, code highlighting and copy buttons · chat history grouped by date · search, pin, rename, delete · export as Markdown / PDF · prompt templates · token usage + cost estimate · dark & light themes · keyboard shortcuts (⌘⇧O new chat, ⌘B sidebar, ⌘K search, Esc close) · fully responsive with a mobile drawer and sticky composer.
