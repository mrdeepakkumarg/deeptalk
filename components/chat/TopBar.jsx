"use client";

import { Menu, Moon, Sun, Activity } from "lucide-react";
import { useStore } from "@/lib/store";
import { getProvider, getModel } from "@/lib/providers/catalog";
import { ProviderMark } from "@/components/shared";

export default function TopBar({ onToggleSidebar }) {
  const settings = useStore((s) => s.settings);
  const generating = useStore((s) => s.generating);
  const setTheme = useStore((s) => s.setTheme);
  const usageStats = useStore((s) => s.usageStats);

  const provider = getProvider(settings.providerId);
  const model = getModel(settings.providerId, settings.modelId);
  const { tokens, cost } = usageStats();

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-bg/90 px-3 sm:px-4 backdrop-blur">
      <button
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
        className="rounded-lg p-2 text-muted transition hover:bg-card hover:text-ink"
      >
        <Menu size={18} />
      </button>

      {provider && model && (
        <button
          onClick={() => useStore.setState({ settingsOpen: true })}
          className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-left transition hover:border-accent/40"
          title="Change provider or model"
        >
          <ProviderMark provider={provider} size={24} />
          <span className="hidden sm:block text-sm text-muted">{provider.name}</span>
          <span className="hidden sm:block text-line">/</span>
          <span className="truncate text-sm font-medium">{model.name}</span>
          <span
            className={`ml-1 h-2 w-2 shrink-0 rounded-full ${
              generating ? "bg-accent animate-blink" : "bg-success"
            }`}
            title={generating ? "Generating" : "Connected"}
            aria-label={generating ? "Generating" : "Connected"}
          />
        </button>
      )}

      <div className="flex-1" />

      {tokens > 0 && (
        <span
          className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted"
          title="Estimated total usage across all chats"
        >
          <Activity size={13} />
          {tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}K` : tokens} tok · ~$
          {cost < 0.01 ? cost.toFixed(4) : cost.toFixed(2)}
        </span>
      )}

      <button
        onClick={() => setTheme(settings.theme === "light" ? "dark" : "light")}
        aria-label="Toggle theme"
        className="rounded-lg p-2 text-muted transition hover:bg-card hover:text-ink"
      >
        {settings.theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
      </button>
    </header>
  );
}
