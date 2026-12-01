import { NextRequest } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const memoryBuckets = new Map<string, BucketEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

export function getClientIdentifier(req: NextRequest, userId?: string): string {
  if (userId) return `user:${userId}`;
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "local-client";
  return `ip:${ip}`;
}

export function checkRateLimit(
  key: string,
  limit = 12,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  const existing = memoryBuckets.get(key) || { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => ts > cutoff);

  if (existing.timestamps.length >= limit) {
    const oldest = existing.timestamps[0] || now;
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  existing.timestamps.push(now);
  memoryBuckets.set(key, existing);

  // Prevent unbounded memory growth
  if (memoryBuckets.size > 5000) {
    const firstKey = memoryBuckets.keys().next().value;
    if (firstKey) memoryBuckets.delete(firstKey);
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.timestamps.length),
    resetInSeconds: Math.ceil(windowMs / 1000),
  };
}