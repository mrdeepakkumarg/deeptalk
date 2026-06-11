"use client";

import { useState } from "react";
import {
  Brain,
  Check,
  ChevronDown,
  Copy,
  Pencil,
  RotateCcw,
  StepForward,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { copyText } from "@/lib/utils";
import Markdown from "./Markdown";

export default function Message({ message, index, isLast, generating }) {
  return message.role === "user" ? (
    <UserMessage message={message} index={index} />
  ) : (
    <AssistantMessage message={message} isLast={isLast} generating={generating} />
  );
}

/* ------------------------------ User ------------------------------ */

function UserMessage({ message, index }) {
  const generate = useStore((s) => s.generate);
  const generating = useStore((s) => s.generating);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(message.content);

  function resend() {
    setEditing(false);
    const t = text.trim();
    if (t) generate({ mode: "send", text: t, editIndex: index });
  }

  return (
    <div className="group mb-5 flex justify-end animate-fade-up">
      <div className="flex max-w-[85%] sm:max-w-[75%] flex-col items-end gap-1.5">
        {editing ? (
          <div className="w-full min-w-[260px] rounded-2xl border border-accent/50 bg-surface p-3">
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={Math.min(8, text.split("\n").length + 1)}
              className="w-full resize-none bg-transparent text-[15px] leading-7 outline-none"
              aria-label="Edit message"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button onClick={() => setEditing(false)} className="btn-ghost px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button onClick={resend} className="btn-accent px-3 py-1.5 text-xs">
                Send
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="whitespace-pre-wrap rounded-3xl rounded-br-lg bg-accent px-4.5 py-3 px-4 text-[15px] leading-7 text-white shadow-[0_4px_20px_rgb(124_58_237/0.25)]">
              {message.content}
            </div>
            {!generating && (
              <button
                onClick={() => {
                  setText(message.content);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 text-xs text-muted opacity-0 transition group-hover:opacity-100 hover:text-ink"
              >
                <Pencil size={12} /> Edit
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------- Assistant ---------------------------- */

function AssistantMessage({ message, isLast, generating }) {
  const generate = useStore((s) => s.generate);
  const thinking = useStore((s) => s.thinking);
  const [copied, setCopied] = useState(false);

  const isStreamingThis = generating && isLast;
  const showThinking = isStreamingThis && thinking && !message.content;

  async function onCopy() {
    if (await copyText(message.content)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="group mb-6 flex justify-start animate-fade-up">
      <div className="w-full max-w-full">
        <div className="mb-1.5 flex items-center gap-2 text-xs text-muted">
          <span className="font-medium text-ink/80">{message.model || "Assistant"}</span>
          {message.stopped && <span className="text-muted">· stopped</span>}
        </div>

        {message.reasoning && <ReasoningPanel text={message.reasoning} open={showThinking} />}

        <div className="rounded-3xl rounded-bl-lg border border-line bg-surface px-4 py-3.5 sm:px-5">
          {showThinking ? (
            <ThinkingIndicator />
          ) : (
            <>
              <Markdown content={message.content} />
              {isStreamingThis && (
                <span className="ml-1 inline-block h-4 w-[2px] translate-y-0.5 animate-blink bg-accent" />
              )}
            </>
          )}
        </div>

        {!isStreamingThis && message.content && (
          <div className="mt-1.5 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
            <ActionBtn onClick={onCopy} label={copied ? "Copied" : "Copy"}>
              {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
            </ActionBtn>
            {isLast && (
              <>
                <ActionBtn onClick={() => generate({ mode: "regenerate" })} label="Regenerate">
                  <RotateCcw size={13} />
                </ActionBtn>
                {(message.finishReason === "length" ||
                  message.finishReason === "max_tokens" ||
                  message.stopped) && (
                  <ActionBtn onClick={() => generate({ mode: "continue" })} label="Continue">
                    <StepForward size={13} />
                  </ActionBtn>
                )}
              </>
            )}
            {message.usage && (
              <span className="ml-2 text-[11px] text-muted">
                {(message.usage.prompt_tokens || 0) + (message.usage.completion_tokens || 0)}{" "}
                tokens
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2.5 py-1 text-sm text-muted">
      <Brain size={15} className="text-accent" />
      <span>Thinking</span>
      <span className="flex gap-1">
        <span className="thinking-dot animate-blink" />
        <span className="thinking-dot animate-blink [animation-delay:150ms]" />
        <span className="thinking-dot animate-blink [animation-delay:300ms]" />
      </span>
    </div>
  );
}

function ReasoningPanel({ text, open: forcedOpen }) {
  const [open, setOpen] = useState(false);
  const isOpen = forcedOpen || open;
  return (
    <div className="mb-2 overflow-hidden rounded-2xl border border-line/70 bg-card/50">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-xs font-medium text-muted transition hover:text-ink"
      >
        <Brain size={13} className="text-accent" />
        Reasoning
        <ChevronDown
          size={13}
          className={`ml-auto transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div className="max-h-56 overflow-y-auto whitespace-pre-wrap border-t border-line/70 px-4 py-3 text-[13px] leading-6 text-muted">
          {text}
        </div>
      )}
    </div>
  );
}

function ActionBtn({ children, label, onClick }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted transition hover:bg-card hover:text-ink"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
