import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { LegalPage } from "@/components/pages/legal-page"
import { TERMS_SECTIONS, TermsBody } from "@/lib/legal/terms"
import { use } from "react"
import { setRequestLocale } from "next-intl/server"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, "terms", "/terms")
}

export default function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale)
  return (
    <LegalPage kind="terms" date="January 19, 2026" sections={TERMS_SECTIONS}>
      <TermsBody />
    </LegalPage>
  )
}
