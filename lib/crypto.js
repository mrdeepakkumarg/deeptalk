/**
 * API keys are encrypted at rest with AES-GCM (Web Crypto) before being
 * written to IndexedDB. The (non-extractable) device key lives only in
 * IndexedDB on this browser.
 *
 * Honest note: client-side encryption protects against casual inspection
 * (e.g. someone skimming localStorage/IndexedDB values), not against an
 * attacker with full control of the same browser profile. Keys are only
 * ever sent directly to the selected provider's API.
 */

import { kvGet, kvSet } from "./db";

const DEVICE_KEY_ID = "device-key-v1";

async function getDeviceKey() {
  let key = await kvGet(DEVICE_KEY_ID);
  if (key instanceof CryptoKey) return key;

  key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false, // non-extractable — IndexedDB can persist CryptoKey objects directly
    ["encrypt", "decrypt"]
  );
  try {
    await kvSet(DEVICE_KEY_ID, key);
    return key;
  } catch {
    // localStorage fallback can't persist CryptoKey: derive a stored raw key instead
    const raw = crypto.getRandomValues(new Uint8Array(32));
    await kvSet(DEVICE_KEY_ID, { raw: Array.from(raw) });
    return importRaw(raw);
  }
}

function importRaw(raw) {
  return crypto.subtle.importKey("raw", new Uint8Array(raw), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function resolveKey() {
  const stored = await kvGet(DEVICE_KEY_ID);
  if (stored instanceof CryptoKey) return stored;
  if (stored?.raw) return importRaw(stored.raw);
  return getDeviceKey();
}

export async function encryptSecret(plain) {
  const key = await resolveKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain)
  );
  return { iv: Array.from(iv), data: Array.from(new Uint8Array(data)) };
}

export async function decryptSecret(box) {
  if (!box) return null;
  const key = await resolveKey();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(box.iv) },
    key,
    new Uint8Array(box.data)
  );
  return new TextDecoder().decode(plain);
}
