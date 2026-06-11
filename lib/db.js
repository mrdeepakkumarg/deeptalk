/**
 * Tiny IndexedDB layer with a localStorage fallback.
 * Stores:
 *  - kv:            settings, encrypted API keys, device crypto key
 *  - conversations: chat threads
 */

const DB_NAME = "deeptalk";
const DB_VERSION = 1;

let dbPromise = null;

function idbAvailable() {
  return typeof indexedDB !== "undefined";
}

function openDB() {
  if (!idbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("conversations"))
        db.createObjectStore("conversations", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(db, store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const result = fn(s);
    t.oncomplete = () => resolve(result?.result ?? result);
    t.onerror = () => reject(t.error);
  });
}

function req(s, op, ...args) {
  return new Promise((resolve, reject) => {
    const r = s[op](...args);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

/* ---------------- KV ---------------- */

export async function kvGet(key) {
  const db = await openDB();
  if (db) {
    const t = db.transaction("kv", "readonly");
    return req(t.objectStore("kv"), "get", key);
  }
  // localStorage fallback (cannot store CryptoKey objects)
  const raw = localStorage.getItem(`deeptalk:kv:${key}`);
  return raw == null ? undefined : JSON.parse(raw);
}

export async function kvSet(key, value) {
  const db = await openDB();
  if (db) {
    const t = db.transaction("kv", "readwrite");
    return req(t.objectStore("kv"), "put", value, key);
  }
  localStorage.setItem(`deeptalk:kv:${key}`, JSON.stringify(value));
}

export async function kvDelete(key) {
  const db = await openDB();
  if (db) {
    const t = db.transaction("kv", "readwrite");
    return req(t.objectStore("kv"), "delete", key);
  }
  localStorage.removeItem(`deeptalk:kv:${key}`);
}

/* ------------- Conversations ------------- */

export async function getAllConversations() {
  const db = await openDB();
  if (db) {
    const t = db.transaction("conversations", "readonly");
    const all = await req(t.objectStore("conversations"), "getAll");
    return all || [];
  }
  const raw = localStorage.getItem("deeptalk:conversations");
  return raw ? JSON.parse(raw) : [];
}

export async function saveConversation(convo) {
  const db = await openDB();
  if (db) {
    const t = db.transaction("conversations", "readwrite");
    return req(t.objectStore("conversations"), "put", convo);
  }
  const all = await getAllConversations();
  const next = [convo, ...all.filter((c) => c.id !== convo.id)];
  localStorage.setItem("deeptalk:conversations", JSON.stringify(next));
}

export async function deleteConversation(id) {
  const db = await openDB();
  if (db) {
    const t = db.transaction("conversations", "readwrite");
    return req(t.objectStore("conversations"), "delete", id);
  }
  const all = await getAllConversations();
  localStorage.setItem(
    "deeptalk:conversations",
    JSON.stringify(all.filter((c) => c.id !== id))
  );
}

export async function clearConversations() {
  const db = await openDB();
  if (db) {
    const t = db.transaction("conversations", "readwrite");
    return req(t.objectStore("conversations"), "clear");
  }
  localStorage.removeItem("deeptalk:conversations");
}
