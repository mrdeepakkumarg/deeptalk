"use client";

/* ---------- Sidebar date grouping ---------- */
export function groupByDate(conversations) {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(now).getTime();
  const yesterday = today - 86400000;
  const week = today - 7 * 86400000;

  const groups = { Pinned: [], Today: [], Yesterday: [], "Previous 7 days": [], Older: [] };
  for (const c of conversations) {
    if (c.pinned) groups.Pinned.push(c);
    else if (c.updatedAt >= today) groups.Today.push(c);
    else if (c.updatedAt >= yesterday) groups.Yesterday.push(c);
    else if (c.updatedAt >= week) groups["Previous 7 days"].push(c);
    else groups.Older.push(c);
  }
  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

/* ---------- Export ---------- */
export function conversationToMarkdown(convo) {
  const lines = [`# ${convo.title}`, ""];
  for (const m of convo.messages) {
    lines.push(m.role === "user" ? "## You" : `## ${m.model || "Assistant"}`);
    lines.push("");
    lines.push(m.content || "");
    lines.push("");
  }
  return lines.join("\n");
}

export function downloadFile(filename, content, type = "text/markdown") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export as PDF via the browser's print dialog (no heavyweight deps). */
export function exportConversationAsPDF(convo) {
  const w = window.open("", "_blank");
  if (!w) return;
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  w.document.write(`<!doctype html><html><head><title>${esc(convo.title)}</title>
    <style>
      body{font-family:Inter,system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 24px;color:#111;line-height:1.6}
      h1{font-size:22px} .role{font-weight:600;margin-top:24px;color:#7C3AED}
      pre{background:#f4f4f5;padding:12px;border-radius:8px;white-space:pre-wrap;font-size:13px}
    </style></head><body><h1>${esc(convo.title)}</h1>`);
  for (const m of convo.messages) {
    w.document.write(
      `<div class="role">${m.role === "user" ? "You" : esc(m.model || "Assistant")}</div><pre>${esc(m.content || "")}</pre>`
    );
  }
  w.document.write("</body></html>");
  w.document.close();
  w.focus();
  w.print();
}

/* ---------- Clipboard ---------- */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ---------- Prompt templates ---------- */
export const PROMPT_TEMPLATES = [
  {
    label: "Build a SaaS landing page",
    prompt:
      "Design and build a modern SaaS landing page for a product called Driftboard (a focus-tracking app). Include hero, features, pricing and FAQ sections with Tailwind CSS.",
  },
  {
    label: "Explain JWT authentication",
    prompt:
      "Explain how JWT authentication works end to end — token structure, signing, refresh tokens, and the most common security pitfalls — with short code examples.",
  },
  {
    label: "Create a React dashboard",
    prompt:
      "Create a React analytics dashboard layout with a sidebar, stat cards, a chart area and a recent-activity table. Use functional components and Tailwind.",
  },
  {
    label: "Improve my SEO",
    prompt:
      "Act as an SEO consultant. Give me a prioritized 30-day plan to improve organic traffic for a small e-commerce site, covering technical SEO, content and links.",
  },
];
