"use client"

import { useTranslations } from "next-intl"
import { reopenConsent } from "@/lib/consent"

/** Footer link that reopens the cookie banner. */
export function CookieSettings({ className }: { className?: string }) {
  const t = useTranslations("Site.cookies")
  return (
    <button type="button" className={className} onClick={reopenConsent}>
      {t("settings")}
    </button>
  )
}

/** "Your Privacy Choices" link with the standard opt-out icon; opens the same banner. */
export function PrivacyChoices({ className }: { className?: string }) {
  const t = useTranslations("Site.cookies")
  return (
    <button type="button" className={className} onClick={reopenConsent}>
      <svg viewBox="0 0 30 14" width="30" height="14" aria-hidden="true">
        <rect x="0.5" y="0.5" width="29" height="13" rx="6.5" fill="#fff" stroke="#06f" />
        <path d="M16.5 0.5H23a6.5 6.5 0 0 1 0 13h-9.5z" fill="#06f" />
        <path d="M5.5 7.2l2.1 2.1 4-4.3" fill="none" stroke="#06f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19.2 4.7l4.6 4.6m0-4.6l-4.6 4.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {t("privacyChoices")}
    </button>
  )
}
