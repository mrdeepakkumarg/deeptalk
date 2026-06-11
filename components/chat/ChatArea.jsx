"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { PROMPT_TEMPLATES } from "@/lib/utils";
import { Logo } from "@/components/shared";
import Message from "./Message";
import Composer from "./Composer";
import { AlertTriangle, X } from "lucide-react";

export default function ChatArea() {
  const activeId = useStore((s) => s.activeId);
  const convo = useStore((s) => s.conversations.find((c) => c.id === s.activeId));
  const generating = useStore((s) => s.generating);
  const error = useStore((s) => s.error);
  const [draft, setDraft] = useState("");

  const scrollRef = useRef(null);
  const pinnedToBottom = useRef(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinnedToBottom.current) el.scrollTop = el.scrollHeight;
  });

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  const hasMessages = convo?.messages?.length > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto"
        key={activeId || "empty"}
      >
        {hasMessages ? (
          <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-8">
            {convo.messages.map((m, i) => (
              <Message
                key={m.id}
                message={m}
                index={i}
                isLast={i === convo.messages.length - 1}
                generating={generating}
              />
            ))}
            <div className="h-4" />
          </div>
        ) : (
          <EmptyState onPick={(p) => setDraft(p)} />
        )}
      </div>

      {error && (
        <div className="mx-auto w-full max-w-3xl px-4">
          <div className="mb-2 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              onClick={() => useStore.setState({ error: null })}
              aria-label="Dismiss error"
              className="rounded p-0.5 hover:bg-red-500/20"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <Composer draft={draft} setDraft={setDraft} />
    </div>
  );
}

function EmptyState({ onPick }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center animate-fade-up">
      <div className="mb-5 opacity-95">
        <Logo size={56} />
      </div>
      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
        What would you like to discuss today?
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Ask anything — or start from one of these.
      </p>

      <div className="mt-7 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
        {PROMPT_TEMPLATES.map((t) => (
          <button
            key={t.label}
            onClick={() => onPick(t.prompt)}
            className="rounded-2xl border border-line bg-surface px-4 py-3.5 text-left text-sm text-muted transition hover:-translate-y-0.5 hover:border-accent/50 hover:bg-card hover:text-ink"
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
