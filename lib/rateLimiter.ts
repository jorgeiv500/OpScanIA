const buckets = new Map<string, number[]>();

export type RateLimitConfig = {
  id: string;
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  success: boolean;
  retryAfter?: number;
};

export function rateLimit({ id, limit, windowMs }: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = buckets.get(id) ?? [];
  const pruned = existing.filter((ts) => ts > windowStart);

  if (pruned.length >= limit) {
    const retryAfter = Math.ceil((pruned[0] + windowMs - now) / 1000);
    buckets.set(id, pruned);
    return { success: false, retryAfter: Math.max(retryAfter, 1) };
  }

  pruned.push(now);
  buckets.set(id, pruned);
  return { success: true };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip") ?? "anonymous";
}
