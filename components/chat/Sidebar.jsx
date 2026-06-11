"use client";

import { useMemo, useState } from "react";
import {
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { groupByDate } from "@/lib/utils";
import { Logo } from "@/components/shared";

export default function Sidebar({ drawer = false }) {
  const conversations = useStore((s) => s.conversations);
  const activeId = useStore((s) => s.activeId);
  const searchQuery = useStore((s) => s.searchQuery);
  const newChat = useStore((s) => s.newChat);
  const setActive = useStore((s) => s.setActive);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => (m.content || "").toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);

  return (
    <aside
      className={`flex h-full w-full flex-col border-r border-line bg-surface ${
        drawer ? "shadow-2xl" : ""
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 pt-5 pb-4">
        <Logo size={26} />
        <span className="text-[15px] font-semibold tracking-tight">DeepTalk</span>
      </div>

      {/* New chat */}
      <div className="px-3">
        <button onClick={newChat} className="btn-accent w-full">
          <Plus size={16} /> New chat
        </button>
      </div>

      {/* Search */}
      <div className="relative mx-3 mt-3">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          id="chat-search"
          value={searchQuery}
          onChange={(e) => useStore.setState({ searchQuery: e.target.value })}
          placeholder="Search conversations"
          className="input pl-9 py-2 text-[13px]"
          aria-label="Search conversations"
        />
      </div>

      {/* History */}
      <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-3" aria-label="Chat history">
        {groups.length === 0 && (
          <p className="px-3 pt-6 text-center text-xs text-muted">
            {searchQuery
              ? "No conversations match that search."
              : "Your conversations will appear here."}
          </p>
        )}
        {groups.map(([label, list]) => (
          <div key={label} className="mb-2">
            <p className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
              {label}
            </p>
            {list.map((c) => (
              <HistoryItem
                key={c.id}
                convo={c}
                active={c.id === activeId}
                onOpen={() => setActive(c.id)}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Settings */}
      <div className="border-t border-line p-3">
        <button
          onClick={() => useStore.setState({ settingsOpen: true, sidebarOpen: false })}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-card hover:text-ink"
        >
          <Settings size={16} /> Settings
        </button>
      </div>
    </aside>
  );
}

function HistoryItem({ convo, active, onOpen }) {
  const renameChat = useStore((s) => s.renameChat);
  const deleteChat = useStore((s) => s.deleteChat);
  const togglePin = useStore((s) => s.togglePin);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(convo.title);

  function commit() {
    setEditing(false);
    if (title.trim() && title !== convo.title) renameChat(convo.id, title);
  }

  return (
    <div
      className={`group flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition cursor-pointer ${
        active ? "bg-card text-ink" : "text-muted hover:bg-card/70 hover:text-ink"
      }`}
      onClick={() => !editing && onOpen()}
    >
      <MessageSquare size={14} className="shrink-0" />
      {editing ? (
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          onClick={(e) => e.stopPropagation()}
          className="w-full bg-transparent text-sm text-ink outline-none"
          aria-label="Rename chat"
        />
      ) : (
        <span className="min-w-0 flex-1 truncate">{convo.title}</span>
      )}

      <span className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
        <IconBtn
          label={convo.pinned ? "Unpin" : "Pin"}
          onClick={(e) => {
            e.stopPropagation();
            togglePin(convo.id);
          }}
        >
          {convo.pinned ? <PinOff size={13} /> : <Pin size={13} />}
        </IconBtn>
        <IconBtn
          label="Rename"
          onClick={(e) => {
            e.stopPropagation();
            setTitle(convo.title);
            setEditing(true);
          }}
        >
          <Pencil size={13} />
        </IconBtn>
        <IconBtn
          label="Delete"
          onClick={(e) => {
            e.stopPropagation();
            deleteChat(convo.id);
          }}
        >
          <Trash2 size={13} />
        </IconBtn>
      </span>
      {convo.pinned && !active && (
        <Pin size={12} className="shrink-0 text-accent group-hover:hidden" />
      )}
    </div>
  );
}

function IconBtn({ children, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-md p-1 text-muted transition hover:bg-line hover:text-ink"
    >
      {children}
    </button>
  );
}
