import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { routing } from "@/i18n/routing"

type Page = "company" | "solutions" | "developers" | "blog" | "events" | "contact" | "privacy" | "terms"

/** Every page path, for the sitemap. "" is the home page. */
export const PATHS = ["", "/company", "/solutions", "/developers", "/blog", "/events", "/contact-us", "/privacy", "/terms"]

/** Canonical URL plus one alternate per language, so each locale is indexed as its own page. */
export function alternates(locale: string, path: string): Metadata["alternates"] {
  const languages: Record<string, string> = Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`]))
  languages["x-default"] = `/${routing.defaultLocale}${path}`
  return { canonical: `/${locale}${path}`, languages }
}

export function openGraph(locale: string, path: string, title: string, description: string): Metadata["openGraph"] {
  return { type: "website", siteName: "GenelineX", locale, url: `/${locale}${path}`, title, description }
}

export async function pageMetadata(locale: string, page: Page, path: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `Meta.${page}` })
  const title = t("title")
  const description = t("description")
  return {
    title,
    description,
    alternates: alternates(locale, path),
    openGraph: openGraph(locale, path, `${title} | GenelineX`, description),
    twitter: { card: "summary_large_image", title: `${title} | GenelineX`, description },
  }
}
