// Server-side proxy for the hero's Kay-X demo. The API key stays here:
// the browser only ever talks to this route.

import { createHmac, timingSafeEqual } from "node:crypto"

export const runtime = "nodejs"
export const maxDuration = 60

const MAX_AUDIO_BYTES = 10 * 1024 * 1024
const MAX_TEXT_CHARS = 500
const WINDOW_MS = 24 * 60 * 60 * 1000
const COOKIE = "kx_demo"

type Problem = "notConnected" | "tooLarge" | "tooLong" | "credits" | "busy" | "failed" | "limit"
type Usage = { count: number; resetAt: number }

// Free tries per visitor per 24 hours. Server-only, so visitors can't change it.
function demoLimit() {
  const n = Number.parseInt(process.env.KAYX_DEMO_LIMIT ?? "", 10)
  return Number.isFinite(n) && n >= 0 ? n : 3
}

// Usage per IP. Kept in memory, so it is per server instance and backs up the
// signed cookie (which a visitor can delete but not edit).
const byIp = new Map<string, Usage>()

const sign = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("base64url")

function fromCookie(req: Request, secret: string, now: number): Usage | null {
  const raw = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1]
  const [count, resetAt, sig] = raw?.split(".") ?? []
  if (!sig) return null
  const expected = Buffer.from(sign(`${count}.${resetAt}`, secret))
  const given = Buffer.from(sig)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  const usage = { count: Number(count), resetAt: Number(resetAt) }
  return usage.resetAt > now ? usage : null
}

function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown"
}

function upstreamProblem(status: number): Problem {
  if (status === 402) return "credits"
  if (status === 429) return "busy"
  return "failed"
}

export async function POST(req: Request) {
  const base = process.env.KAYX_API_URL
  const key = process.env.KAYX_API_KEY
  if (!base || !key) return Response.json({ problem: "notConnected" }, { status: 503 })

  // Only this site may spend the demo's credits.
  const origin = req.headers.get("origin")
  if (origin && new URL(origin).host !== req.headers.get("host")) return Response.json({ problem: "failed" }, { status: 403 })

  const limit = demoLimit()
  const now = Date.now()
  const ip = clientIp(req)
  const cookie = fromCookie(req, key, now)
  const perIp = byIp.get(ip)
  const fresh = { count: 0, resetAt: now + WINDOW_MS }
  // Whichever record has seen more tries wins, so deleting the cookie doesn't reset it.
  const usage = [cookie, perIp && perIp.resetAt > now ? perIp : null].reduce<Usage>(
    (most, u) => (u && u.count > most.count ? u : most),
    fresh,
  )
  const remaining = Math.max(0, limit - usage.count)

  const fail = (problem: Problem, status: number) => Response.json({ problem, remaining }, { status })

  // Counts one try and returns the result with the visitor's new allowance.
  const succeed = (data: object) => {
    const next = { count: usage.count + 1, resetAt: usage.resetAt }
    byIp.set(ip, next)
    if (byIp.size > 5000) for (const [k, u] of byIp) if (u.resetAt <= now) byIp.delete(k)
    const value = `${next.count}.${next.resetAt}`
    const maxAge = Math.ceil((next.resetAt - now) / 1000)
    return Response.json(
      { ...data, remaining: Math.max(0, limit - next.count) },
      {
        headers: {
          "Set-Cookie": `${COOKIE}=${value}.${sign(value, key)}; Path=/api/kayx; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`,
        },
      },
    )
  }

  const headers = { "X-API-Key": key }

  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const file = (await req.formData()).get("file")
    if (!(file instanceof Blob) || file.size === 0) return fail("failed", 400)
    if (file.size > MAX_AUDIO_BYTES) return fail("tooLarge", 413)
    if (remaining === 0) return fail("limit", 429)

    const body = new FormData()
    body.append("file", file, "clip")
    const res = await fetch(`${base}/api/v1/transcribe`, { method: "POST", headers, body })
    if (!res.ok) return fail(upstreamProblem(res.status), 502)
    const raw = await res.json()
    return succeed({ transcript: raw.krio_text ?? "", english: raw.english ?? "", raw })
  }

  const { text, translate } = await req.json().catch(() => ({}))
  if (typeof text !== "string" || text.trim() === "") return fail("failed", 400)
  if (text.length > MAX_TEXT_CHARS) return fail("tooLong", 413)
  // Krio only: nothing to send to Kay-X, so it doesn't use a try.
  if (!translate) return Response.json({ transcript: text, english: "", raw: { krio_text: text }, remaining })
  if (remaining === 0) return fail("limit", 429)

  const res = await fetch(`${base}/api/v1/translate`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ text, source_lang: "kri", target_lang: "en" }),
  })
  if (!res.ok) return fail(upstreamProblem(res.status), 502)
  const raw = await res.json()
  return succeed({ transcript: text, english: raw.translated_text ?? "", raw })
}
