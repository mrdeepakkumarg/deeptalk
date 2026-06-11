"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { PROVIDERS, getProvider } from "@/lib/providers/catalog";
import { getAdapter } from "@/lib/providers/adapters";
import {
  conversationToMarkdown,
  downloadFile,
  exportConversationAsPDF,
} from "@/lib/utils";
import { Modal, ProviderMark, MeterDots } from "@/components/shared";

export default function SettingsModal() {
  const open = useStore((s) => s.settingsOpen);
  const settings = useStore((s) => s.settings);
  const saveSettings = useStore((s) => s.saveSettings);
  const setTheme = useStore((s) => s.setTheme);
  const hasApiKey = useStore((s) => s.hasApiKey);

  const [providerId, setProviderId] = useState(settings.providerId);
  const [keyStatus, setKeyStatus] = useState({});

  useEffect(() => {
    if (open) setProviderId(settings.providerId);
  }, [open, settings.providerId]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const entries = await Promise.all(
        PROVIDERS.map(async (p) => [p.id, await hasApiKey(p.id)])
      );
      setKeyStatus(Object.fromEntries(entries));
    })();
  }, [open, hasApiKey]);

  const provider = getProvider(providerId);

  async function selectModel(modelId) {
    if (!keyStatus[providerId]) return; // needs a key first
    await saveSettings({ providerId, modelId });
  }

  return (
    <Modal
      open={open}
      onClose={() => useStore.setState({ settingsOpen: false })}
      title="Settings"
      wide
    >
      <div className="space-y-8">
        {/* Provider */}
        <section>
          <SectionTitle>Provider</SectionTitle>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                onClick={() => setProviderId(p.id)}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition hover:border-accent/50 ${
                  providerId === p.id ? "border-accent bg-card" : "border-line bg-surface"
                }`}
              >
                <ProviderMark provider={p} size={30} />
                <span className="text-xs font-medium">{p.name}</span>
                <span
                  className={`text-[10px] ${
                    keyStatus[p.id] ? "text-success" : "text-muted"
                  }`}
                >
                  {keyStatus[p.id] ? "Key saved" : "No key"}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Model */}
        {provider && (
          <section>
            <SectionTitle>Model</SectionTitle>
            {!keyStatus[providerId] && (
              <p className="mb-2 text-xs text-muted">
                Add a {provider.name} API key below to use these models.
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {provider.models.map((m) => {
                const active =
                  settings.providerId === providerId && settings.modelId === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => selectModel(m.id)}
                    disabled={!keyStatus[providerId]}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition hover:border-accent/50 disabled:opacity-40 ${
                      active ? "border-accent bg-card" : "border-line bg-surface"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                        <span>{m.context}</span>
                        <MeterDots level={m.speed} icon="speed" />
                        <MeterDots level={m.cost} icon="cost" />
                      </div>
                    </div>
                    {active && <Check size={16} className="shrink-0 text-accent" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* API key */}
        {provider && (
          <KeySection
            provider={provider}
            onSaved={() => setKeyStatus((s) => ({ ...s, [provider.id]: true }))}
          />
        )}

        {/* Theme */}
        <section>
          <SectionTitle>Theme</SectionTitle>
          <div className="flex gap-2">
            {[
              { id: "dark", label: "Dark", icon: Moon },
              { id: "light", label: "Light", icon: Sun },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTheme(id)}
                className={`btn-ghost flex-1 ${
                  settings.theme === id ? "border-accent bg-card" : ""
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        </section>

        {/* Data */}
        <DataSection />
      </div>
    </Modal>
  );
}

function KeySection({ provider, onSaved }) {
  const saveApiKey = useStore((s) => s.saveApiKey);
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    setKey("");
    setMsg(null);
  }, [provider.id]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const result = await getAdapter(provider.id).validateKey(key);
      if (!result.ok) {
        setMsg({ error: true, text: result.reason });
        return;
      }
      await saveApiKey(provider.id, key);
      onSaved();
      setKey("");
      setMsg({ error: false, text: `${provider.name} key saved.` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <SectionTitle>{provider.name} API key</SectionTitle>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={show ? "text" : "password"}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={provider.keyHint}
            autoComplete="off"
            spellCheck={false}
            className="input pr-11 font-mono text-[13px]"
            aria-label={`${provider.name} API key`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide key" : "Show key"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:bg-card hover:text-ink"
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <button onClick={save} disabled={busy || !key.trim()} className="btn-accent">
          {busy ? <Loader2 size={15} className="animate-spin" /> : "Save"}
        </button>
      </div>
      {msg && (
        <p className={`mt-2 text-xs ${msg.error ? "text-red-400" : "text-success"}`}>
          {msg.text}
        </p>
      )}
      <p className="mt-2 text-[11px] text-muted">
        Encrypted and stored only in this browser; sent only to {provider.name}.
      </p>
    </section>
  );
}

function DataSection() {
  const conversations = useStore((s) => s.conversations);
  const activeId = useStore((s) => s.activeId);
  const deleteAllChats = useStore((s) => s.deleteAllChats);
  const [confirming, setConfirming] = useState(false);

  const active = conversations.find((c) => c.id === activeId);

  function exportAllMarkdown() {
    const md = conversations.map(conversationToMarkdown).join("\n\n---\n\n");
    downloadFile("deeptalk-export.md", md);
  }

  return (
    <section>
      <SectionTitle>Your data</SectionTitle>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button onClick={exportAllMarkdown} disabled={!conversations.length} className="btn-ghost justify-start">
          <Download size={15} /> Export all as Markdown
        </button>
        <button
          onClick={() => active && exportConversationAsPDF(active)}
          disabled={!active}
          className="btn-ghost justify-start"
          title={active ? "Export the open chat as PDF" : "Open a chat first"}
        >
          <FileDown size={15} /> Export current chat as PDF
        </button>
        {confirming ? (
          <button
            onClick={() => {
              deleteAllChats();
              setConfirming(false);
            }}
            className="btn-ghost justify-start border-red-500/40 text-red-400 hover:bg-red-500/10 sm:col-span-2"
          >
            <Trash2 size={15} /> Click again to permanently delete all chats
          </button>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            disabled={!conversations.length}
            className="btn-ghost justify-start sm:col-span-2"
          >
            <Trash2 size={15} /> Delete all chats
          </button>
        )}
      </div>
    </section>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
      {children}
    </h3>
  );
}
