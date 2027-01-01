import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { useTranslations } from "next-intl"
import { rich } from "@/components/ds/rich"
import { PageHero } from "@/components/pages/page-hero"
import { Research } from "@/components/home/research"
import { use } from "react"
import { setRequestLocale } from "next-intl/server"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, "blog", "/blog")
}

export default function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale)
  const t = useTranslations("Pages.blog")
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t.rich("title", rich)} lead={t("lead")} />
      <Research bare />
    </>
  )
}
