import type { ReactNode } from "react"
import type { Metadata, Viewport } from "next"
import { Newsreader, Schibsted_Grotesk, Martian_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { notFound } from "next/navigation"
import { NextIntlClientProvider, hasLocale } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"
import { SmoothScroll } from "@/components/motion/smooth-scroll"
import { CookieBanner } from "@/components/site/cookie-banner"
import { routing } from "@/i18n/routing"
import { SITE_URL } from "@/lib/site"
import { alternates, openGraph } from "@/lib/seo"
import "../tailwind.css"
import "@/styles/main.scss"

// Latin alone covers all seven locales (Chinese falls back to system fonts),
// so the latin-ext files are never downloaded or preloaded.
const display = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
})

const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
})

// Small labels only: not worth a preload competing with the page's CSS.
const mono = Martian_Mono({
  subsets: ["latin"],
  axes: ["wdth"],
  preload: false,
  variable: "--font-martian",
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Meta.site" })
  const title = t("title")
  const description = t("description")
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | GenelineX" },
    description,
    keywords: ["AI interfaces", "voice interface", "Africa", "African languages", "Krio", "speech-to-text", "Synapse", "Kay-X", "KACCP"],
    authors: [{ name: "GenelineX" }],
    alternates: alternates(locale, ""),
    openGraph: openGraph(locale, "", title, description),
    twitter: { card: "summary_large_image", title, description },
    icons: { icon: "/logo.png", shortcut: "/logo.png", apple: "/logo.png" },
  }
}

export const viewport: Viewport = {
  themeColor: "#eff0ec",
  width: "device-width",
  initialScale: 1,
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const messages = await getMessages()
  const t = await getTranslations("Site")

  return (
    <html lang={locale} className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <noscript>
          <style>{`[data-in],[data-r]{opacity:1!important}`}</style>
        </noscript>
        <a href="#main" className="skip-link">
          {t("skip")}
        </a>
        <NextIntlClientProvider messages={messages}>
          <SmoothScroll />
          {children}
          <CookieBanner />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  )
}
