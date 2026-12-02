import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data");

function ensureLocalDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {}
}

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

export async function kvGetJson<T>(key: string, fallback: T): Promise<T> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const res = await fetch(`${upstash.url}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${upstash.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const payload = await res.json();
        if (payload?.result) {
          return JSON.parse(payload.result) as T;
        }
      }
      return fallback;
    } catch {
      return fallback;
    }
  }

  // Local / ephemeral fallback
  try {
    ensureLocalDir();
    const safeFile = key.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
    const fullPath = path.join(DATA_DIR, safeFile);
    if (!fs.existsSync(fullPath)) return fallback;
    return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export async function kvSetJson<T>(key: string, value: T): Promise<void> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      await fetch(`${upstash.url}/set/${encodeURIComponent(key)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(JSON.stringify(value)),
      });
      return;
    } catch {}
  }

  // Local / ephemeral fallback
  try {
    ensureLocalDir();
    const safeFile = key.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
    const fullPath = path.join(DATA_DIR, safeFile);
    fs.writeFileSync(fullPath, JSON.stringify(value, null, 2), "utf8");
  } catch {}
}

export function getStorageMode(): "upstash-redis" | "local-ephemeral" {
  return getUpstashConfig() ? "upstash-redis" : "local-ephemeral";
}