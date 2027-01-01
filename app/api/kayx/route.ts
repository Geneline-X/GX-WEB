// Server-side proxy for the hero's Kay-X demo. The API key stays here:
// the browser only ever talks to this route.

export const runtime = "nodejs"
export const maxDuration = 60

const MAX_AUDIO_BYTES = 10 * 1024 * 1024
const MAX_TEXT_CHARS = 500

type Problem = "notConnected" | "tooLarge" | "tooLong" | "credits" | "busy" | "failed"

const fail = (problem: Problem, status: number) => Response.json({ problem }, { status })

function upstreamProblem(status: number): Problem {
  if (status === 402) return "credits"
  if (status === 429) return "busy"
  return "failed"
}

export async function POST(req: Request) {
  const base = process.env.KAYX_API_URL
  const key = process.env.KAYX_API_KEY
  if (!base || !key) return fail("notConnected", 503)

  // Only this site may spend the demo's credits.
  const origin = req.headers.get("origin")
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail("failed", 403)

  const headers = { "X-API-Key": key }

  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const file = (await req.formData()).get("file")
    if (!(file instanceof Blob) || file.size === 0) return fail("failed", 400)
    if (file.size > MAX_AUDIO_BYTES) return fail("tooLarge", 413)

    const body = new FormData()
    body.append("file", file, "clip")
    const res = await fetch(`${base}/api/v1/transcribe`, { method: "POST", headers, body })
    if (!res.ok) return fail(upstreamProblem(res.status), 502)
    const raw = await res.json()
    return Response.json({ transcript: raw.krio_text ?? "", english: raw.english ?? "", raw })
  }

  const { text, translate } = await req.json().catch(() => ({}))
  if (typeof text !== "string" || text.trim() === "") return fail("failed", 400)
  if (text.length > MAX_TEXT_CHARS) return fail("tooLong", 413)
  if (!translate) return Response.json({ transcript: text, english: "", raw: { krio_text: text } })

  const res = await fetch(`${base}/api/v1/translate`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ text, source_lang: "kri", target_lang: "en" }),
  })
  if (!res.ok) return fail(upstreamProblem(res.status), 502)
  const raw = await res.json()
  return Response.json({ transcript: text, english: raw.translated_text ?? "", raw })
}
