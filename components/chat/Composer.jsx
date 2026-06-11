"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, Image as ImageIcon, Paperclip, Square, X } from "lucide-react";
import { useStore } from "@/lib/store";

const MAX_ROWS = 10;
const ACCEPT = ".pdf,.docx,.txt,.md,image/*";
const MAX_TEXT_BYTES = 200_000;

export default function Composer({ draft, setDraft }) {
  const generate = useStore((s) => s.generate);
  const stopGeneration = useStore((s) => s.stopGeneration);
  const generating = useStore((s) => s.generating);

  const [attachments, setAttachments] = useState([]);
  const taRef = useRef(null);
  const fileRef = useRef(null);

  /* Auto-expand 1 → 10 rows */
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    const line = 24;
    const max = line * MAX_ROWS + 16;
    ta.style.height = Math.min(ta.scrollHeight, max) + "px";
    ta.style.overflowY = ta.scrollHeight > max ? "auto" : "hidden";
  }, [draft]);

  useEffect(() => {
    if (draft) taRef.current?.focus();
  }, [draft]);

  async function addFiles(files) {
    const next = [];
    for (const file of files) {
      const isText = /\.(txt|md|csv|json)$/i.test(file.name) || file.type.startsWith("text/");
      let text = null;
      if (isText && file.size <= MAX_TEXT_BYTES) {
        text = await file.text();
      }
      next.push({
        id: `${file.name}-${file.size}-${Date.now()}`,
        name: file.name,
        size: file.size,
        kind: file.type.startsWith("image/") ? "image" : "doc",
        text,
      });
    }
    setAttachments((a) => [...a, ...next]);
  }

  function buildPrompt() {
    let prompt = draft.trim();
    const withText = attachments.filter((a) => a.text);
    const withoutText = attachments.filter((a) => !a.text);
    if (withText.length) {
      prompt +=
        "\n\n" +
        withText
          .map((a) => `--- Attached file: ${a.name} ---\n${a.text}`)
          .join("\n\n");
    }
    if (withoutText.length) {
      prompt += `\n\n(Attached: ${withoutText.map((a) => a.name).join(", ")} — content not extracted in-browser.)`;
    }
    return prompt;
  }

  function send() {
    const text = buildPrompt();
    if (!text.trim() || generating) return;
    setDraft("");
    setAttachments([]);
    generate({ mode: "send", text });
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="shrink-0 border-t border-line bg-bg px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 sm:px-4">
      <div className="mx-auto w-full max-w-3xl">
        {/* attachment chips */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-muted"
              >
                {a.kind === "image" ? <ImageIcon size={12} /> : <FileText size={12} />}
                <span className="max-w-[160px] truncate">{a.name}</span>
                <button
                  onClick={() => setAttachments((list) => list.filter((x) => x.id !== a.id))}
                  aria-label={`Remove ${a.name}`}
                  className="rounded p-0.5 hover:bg-line hover:text-ink"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 rounded-3xl border border-line bg-surface p-2 shadow-[0_8px_30px_rgb(0_0_0/0.25)] transition focus-within:border-accent/50">
          <button
            onClick={() => fileRef.current?.click()}
            aria-label="Attach files"
            title="Attach files (PDF, DOCX, TXT, images)"
            className="rounded-xl p-2.5 text-muted transition hover:bg-card hover:text-ink"
          >
            <Paperclip size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              addFiles(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />

          <textarea
            ref={taRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message DeepTalk…"
            aria-label="Message"
            className="max-h-[256px] min-h-[24px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 outline-none placeholder:text-muted/60"
          />

          {generating ? (
            <button
              onClick={stopGeneration}
              aria-label="Stop generating"
              title="Stop generating"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-bg transition hover:opacity-90"
            >
              <Square size={14} fill="currentColor" />
            </button>
          ) : (
            <button
              onClick={send}
              disabled={!draft.trim() && attachments.length === 0}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-white transition hover:brightness-110 active:scale-95 disabled:opacity-30"
            >
              <ArrowUp size={18} strokeWidth={2.5} />
            </button>
          )}
        </div>

        <p className="mt-2 hidden sm:block text-center text-[11px] text-muted/70">
          Enter to send · Shift+Enter for a new line · Models can make mistakes
        </p>
      </div>
    </div>
  );
}
