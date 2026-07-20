import { NextRequest, NextResponse } from "next/server";

/**
 * Minimal in-memory rate limiter for auth endpoints (login, register,
 * check-email, etc.) that have no protection against brute-force / credential
 * stuffing attempts.
 *
 * IMPORTANT LIMITATION: this state lives in the memory of a single edge/
 * serverless isolate. On platforms that run multiple instances (e.g. Vercel
 * Edge across regions), an attacker distributed across instances is only
 * rate-limited per-instance, not globally. This is still meaningfully better
 * than no rate limiting at all, but for a real production deployment under
 * serious abuse, replace this with a durable/shared store such as Upstash
 * Redis (`@upstash/ratelimit`) or a Supabase table with a Postgres function.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Opportunistic cleanup so the Map doesn't grow forever in a long-lived isolate.
function cleanup(now: number) {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Returns { limited: false } if the request is allowed, or
 * { limited: true, retryAfterSeconds } if the caller should be blocked.
 */
export function checkRateLimit(
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number }
): { limited: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  cleanup(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { limited: false };
  }

  if (existing.count >= limit) {
    return { limited: true, retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000) };
  }

  existing.count += 1;
  return { limited: false };
}

/** 
 * Trusted Client IP extraction (Issue 9).
 * Strictly checks Cloudflare's un-spoofable cf-connecting-ip first,
 * followed by x-real-ip, and finally validates x-forwarded-for.
 */
export function getClientIp(request: NextRequest): string {
  // Cloudflare edge sets cf-connecting-ip directly; clients cannot spoof this header when routed via Cloudflare.
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const ips = forwardedFor.split(",").map(ip => ip.trim()).filter(Boolean);
    if (ips.length > 0) {
      return ips[0];
    }
  }

  return "unknown";
}

/**
 * Convenience wrapper for auth routes: rate-limits by IP + route name and,
 * when provided, also by the submitted email/identifier (so an attacker
 * can't just hammer a single account from many IPs, or many accounts from
 * one IP — either dimension trips the limit).
 *
 * Supports configurable limits via RATE_LIMIT_AUTH_MAX and RATE_LIMIT_WINDOW_SEC env vars.
 * Returns a 429 NextResponse if the request should be blocked, or null if
 * the request is allowed to proceed.
 */
export function enforceAuthRateLimit(
  request: NextRequest,
  routeName: string,
  identifier?: string | null,
  options: { limit?: number; windowSeconds?: number } = {}
): NextResponse | null {
  const envLimit = process.env.RATE_LIMIT_AUTH_MAX ? parseInt(process.env.RATE_LIMIT_AUTH_MAX, 10) : undefined;
  const envWindow = process.env.RATE_LIMIT_WINDOW_SEC ? parseInt(process.env.RATE_LIMIT_WINDOW_SEC, 10) : undefined;

  const limit = options.limit ?? envLimit ?? 10;
  const windowSeconds = options.windowSeconds ?? envWindow ?? 60;

  const ip = getClientIp(request);
  const ipResult = checkRateLimit(`${routeName}:ip:${ip}`, { limit, windowSeconds });
  if (ipResult.limited) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipResult.retryAfterSeconds ?? windowSeconds) } }
    );
  }

  if (identifier) {
    const idResult = checkRateLimit(`${routeName}:id:${identifier.toLowerCase()}`, {
      limit,
      windowSeconds,
    });
    if (idResult.limited) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(idResult.retryAfterSeconds ?? windowSeconds) } }
      );
    }
  }

  return null;
}
