import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { useTranslations } from "next-intl"
import { rich } from "@/components/ds/rich"
import { PageHero } from "@/components/pages/page-hero"
import { WaitlistButton } from "@/components/pages/waitlist"
import { use } from "react"
import { setRequestLocale } from "next-intl/server"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, "developers", "/developers")
}

export default function DevelopersPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale)
  const t = useTranslations("Pages.developers")
  return (
    <PageHero eyebrow={t("eyebrow")} title={t.rich("title", rich)} lead={t("lead")}>
      <div data-r>
        <WaitlistButton size="lg">{t("waitlist.cta")}</WaitlistButton>
      </div>
    </PageHero>
  )
}
