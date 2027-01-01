import { use, type ReactNode } from "react"
import { Announce } from "@/components/site/announce"
import { Nav } from "@/components/site/nav"
import { Footer } from "@/components/site/footer"
import { setRequestLocale } from "next-intl/server"

export default function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale)
  return (
    <>
      <Announce />
      <Nav />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  )
}
