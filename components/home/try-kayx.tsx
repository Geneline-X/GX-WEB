"use client"

import { useId, useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ArrowUp, Mic, Square, Upload, X, Code2 } from "lucide-react"
import { Link } from "@/i18n/routing"
import { StatusDot } from "@/components/ds/primitives"
import { useRecorder, clock } from "@/hooks/use-recorder"
import { EXTERNAL } from "@/lib/site"
import styles from "./try-kayx.module.scss"

type Mode = "speak" | "upload"
type Output = "transcript" | "english" | "both"
type Tab = "transcript" | "english" | "json"
type Problem = "denied" | "unsupported" | "badFile" | "notConnected" | "tooLarge" | "tooLong" | "credits" | "busy" | "failed" | "limit"
type Result = { transcript: string; english: string; raw: unknown }

const TABS: Record<Output, Tab[]> = {
  transcript: ["transcript", "json"],
  english: ["english", "json"],
  both: ["transcript", "english", "json"],
}

const MODES = [
  { value: "speak", icon: Mic },
  { value: "upload", icon: Upload },
] as const

/** Radio group styled as a segmented control (arrow keys work natively). */
function Choice<V extends string>({
  name,
  value,
  onChange,
  options,
  variant = "segment",
}: {
  name: string
  value: V
  onChange: (v: V) => void
  options: { value: V; label: ReactNode; hint?: string }[]
  variant?: "segment" | "chips"
}) {
  return (
    <div className={styles[variant]}>
      {options.map((o) => (
        <label key={o.value} className={styles.opt}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>
            {o.label}
            {o.hint && <small>{o.hint}</small>}
          </span>
        </label>
      ))}
    </div>
  )
}

/** Exa-style try-it box for Kay-X. Requests go through /api/kayx, which holds the key. */
export function TryKayX() {
  const t = useTranslations("Home.try")
  const rec = useRecorder()
  const file = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<Mode>("speak")
  const [output, setOutput] = useState<Output>("both")
  const [tab, setTab] = useState<Tab>("transcript")
  const [text, setText] = useState("")
  const [working, setWorking] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [failure, setFailure] = useState<Problem | null>(null)
  // Free tries left today, as reported by the server (unknown until the first request).
  const [remaining, setRemaining] = useState<number | null>(null)
  const fieldId = useId()
  const typed = text.trim() !== ""
  const tabs = TABS[output]
  const shown = tabs.includes(tab) ? tab : tabs[0]
  const problem: Problem | null = rec.problem ?? failure

  const reset = () => {
    setResult(null)
    setFailure(null)
  }

  const send = async () => {
    reset()
    if (remaining === 0) return setFailure("limit")
    setWorking(true)
    try {
      let init: RequestInit
      if (rec.state === "ready" && rec.audio) {
        const body = new FormData()
        body.append("file", rec.audio.blob)
        init = { method: "POST", body }
      } else {
        init = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.trim(), translate: output !== "transcript" }),
        }
      }
      const res = await fetch("/api/kayx", init)
      const data = await res.json().catch(() => ({ problem: "failed" }))
      if (typeof data.remaining === "number") setRemaining(data.remaining)
      if (res.ok) setResult(data)
      else setFailure(data.problem ?? "failed")
    } catch {
      setFailure("failed")
    } finally {
      setWorking(false)
    }
  }

  // One button: stop a recording, send a clip or typed text, or start capturing audio.
  const main = () => {
    if (working) return
    if (rec.state === "recording") return rec.stop()
    if (rec.state === "ready" || typed) return send()
    reset()
    if (mode === "upload") return file.current?.click()
    rec.start()
  }

  const sending = rec.state === "ready" || (rec.state === "idle" && typed)
  const mainLabel =
    rec.state === "recording" ? t("stop") : sending ? t("send") : mode === "upload" ? t("upload") : t("record")
  const MainIcon = rec.state === "recording" ? Square : sending ? ArrowUp : mode === "upload" ? Upload : Mic

  return (
    <section className={styles.box} aria-label={t("label")}>
      <div className={styles.input} data-state={rec.state}>
        <div className={styles.line}>
          <canvas ref={rec.canvas} aria-hidden="true" />
          {rec.state === "idle" && (
            <>
              <label htmlFor={fieldId} className="sr-only">
                {t("fieldLabel")}
              </label>
              <textarea
                id={fieldId}
                className={styles.field}
                rows={1}
                lang="kri"
                value={text}
                placeholder={t("placeholder")}
                autoComplete="off"
                maxLength={500}
                onChange={(e) => {
                  setText(e.target.value)
                  reset()
                }}
                onKeyDown={(e) => {
                  // Enter sends, Shift+Enter adds a line.
                  if (e.key === "Enter" && !e.shiftKey && typed) {
                    e.preventDefault()
                    if (!working) send()
                  }
                }}
              />
            </>
          )}
          <p className={styles.prompt} role="status" aria-live="polite">
            {rec.state === "recording" && (
              <>
                <StatusDot tone="live" pulse /> {t("recording")} <span className="t-num">{clock(rec.elapsed)}</span>
              </>
            )}
            {rec.state === "ready" && (
              <>
                {t("ready")} <span className="t-num">{clock(rec.elapsed)}</span>
              </>
            )}
          </p>
        </div>

        <div className={styles.bar}>
          <fieldset className={styles.fieldset}>
            <legend className="sr-only">{t("mode")}</legend>
            <Choice
              name="try-mode"
              value={mode}
              onChange={setMode}
              options={MODES.map(({ value, icon: Icon }) => ({
                value,
                label: (
                  <>
                    <Icon aria-hidden className={styles.modeIcon} />
                    {t(value)}
                  </>
                ),
              }))}
            />
          </fieldset>
          <div className={styles.actions}>
            {rec.state !== "idle" && (
              <button
                type="button"
                className={styles.clear}
                onClick={() => {
                  rec.clear()
                  reset()
                }}
              >
                <X aria-hidden />
                <span className="sr-only">{t("clear")}</span>
              </button>
            )}
            <button
              type="button"
              className={styles.go}
              onClick={main}
              disabled={working}
              aria-busy={working || undefined}
              data-recording={rec.state === "recording" || undefined}
            >
              <MainIcon aria-hidden />
              <span className="sr-only">{mainLabel}</span>
            </button>
            <input
              ref={file}
              type="file"
              accept="audio/*"
              aria-label={t("upload")}
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f && f.size > 10 * 1024 * 1024) setFailure("tooLarge")
                else if (f) rec.load(f)
                e.target.value = ""
              }}
            />
          </div>
        </div>
      </div>

      <div className={styles.panels}>
        <div className={styles.options}>
          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>{t("language")}</legend>
            <Choice name="try-lang" value="kri" onChange={() => {}} options={[{ value: "kri", label: "Krio", hint: "kri" }]} />
          </fieldset>
          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>{t("output")}</legend>
            <Choice
              name="try-output"
              variant="chips"
              value={output}
              onChange={setOutput}
              options={(["transcript", "english", "both"] as const).map((o) => ({ value: o, label: t(`outputs.${o}`) }))}
            />
          </fieldset>
          <div className={styles.links}>
            <Link href="/developers" className={styles.chip}>
              <Code2 aria-hidden />
              <span className="sr-only">{t("api")}</span>
            </Link>
          </div>
        </div>

        <div className={styles.output}>
          <p className={styles.label} aria-hidden="true">
            {t("tabs.label")}
          </p>
          <div className={styles.outputHead}>
            <fieldset className={styles.fieldset}>
              <legend className="sr-only">{t("tabs.label")}</legend>
              <Choice
                name="try-tab"
                value={shown}
                onChange={setTab}
                options={tabs.map((o) => ({ value: o, label: t(`tabs.${o}`) }))}
              />
            </fieldset>
            {remaining !== null && <span className={styles.quota}>{t("remaining", { count: remaining })}</span>}
            <span className={styles.badge} translate="no">
              Kay-X
            </span>
          </div>

          <div className={styles.results} aria-live="polite">
            {result && !problem ? (
              shown === "json" ? (
                <pre className={styles.json}>
                  <code>{JSON.stringify(result.raw, null, 2)}</code>
                </pre>
              ) : (
                <p className={styles.result} lang={shown === "transcript" ? "kri" : "en"}>
                  {shown === "transcript" ? result.transcript : result.english}
                </p>
              )
            ) : (
              <>
                {/* Empty result slots until Kay-X returns a result. */}
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={styles.slot} aria-hidden="true" data-working={working || undefined}>
                    <span />
                    <span />
                  </div>
                ))}
                <div className={styles.message}>
                  {problem && problem !== "notConnected" ? (
                    <p role="alert" className={styles.problem}>
                      {t(`problems.${problem}`)}
                    </p>
                  ) : problem === "notConnected" ? (
                    <p>
                      {t("notConnected")}{" "}
                      <a href={EXTERNAL.kayx} target="_blank" rel="noreferrer">
                        Kay-X
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </p>
                  ) : (
                    <p>{working ? t("working") : t("outputEmpty")}</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
