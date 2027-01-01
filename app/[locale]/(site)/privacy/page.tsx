import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { LegalPage } from "@/components/pages/legal-page"
import { PRIVACY_SECTIONS, PrivacyBody } from "@/lib/legal/privacy"
import { use } from "react"
import { setRequestLocale } from "next-intl/server"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, "privacy", "/privacy")
}

export default function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale)
  return (
    <LegalPage kind="privacy" date="January 19, 2026" sections={PRIVACY_SECTIONS}>
      <PrivacyBody />
    </LegalPage>
  )
}
