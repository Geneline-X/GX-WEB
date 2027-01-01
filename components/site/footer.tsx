import { useTranslations } from "next-intl"
import { Link } from "@/i18n/routing"
import { EXTERNAL, PRODUCTS } from "@/lib/site"
import { Logo } from "./logo"
import { LocaleSelect } from "./locale-select"
import { CookieSettings, PrivacyChoices } from "./cookie-settings"
import { SocialIcon } from "./social-icon"
import styles from "./footer.module.scss"

const SOCIAL = [
  { key: "linkedin", name: "LinkedIn", href: EXTERNAL.linkedin },
  { key: "x", name: "X", href: EXTERNAL.x },
  { key: "github", name: "GitHub", href: EXTERNAL.github },
  { key: "facebook", name: "Facebook", href: EXTERNAL.facebook },
  { key: "tiktok", name: "TikTok", href: EXTERNAL.tiktok },
  { key: "youtube", name: "YouTube", href: EXTERNAL.youtube },
  { key: "medium", name: "Medium", href: EXTERNAL.medium },
  { key: "whatsapp", name: "WhatsApp channel", href: EXTERNAL.whatsapp },
] as const

export function Footer() {
  const t = useTranslations("Site")
  const year = new Date().getFullYear()

  const columns = [
    {
      title: t("footer.products"),
      links: PRODUCTS.map((p) => ({ label: t(`products.${p.key}.name`), href: p.href })),
    },
    {
      title: t("footer.company"),
      links: [
        { label: t("footer.about"), href: "/company" },
        { label: t("footer.events"), href: "/events" },
        { label: t("footer.contact"), href: "/contact-us" },
      ],
    },
    {
      title: t("footer.resources"),
      links: [
        { label: t("footer.research"), href: "/blog" },
        { label: t("footer.developers"), href: "/developers" },
        { label: t("footer.github"), href: EXTERNAL.github },
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        { label: t("footer.privacy"), href: "/privacy" },
        { label: t("footer.terms"), href: "/terms" },
      ],
    },
  ]

  return (
    <footer className={styles.footer} data-theme="dark">
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo />
          <p className={styles.tagline}>{t("footer.tagline")}</p>
          <LocaleSelect placement="top" />
        </div>

        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className={styles.col}>
            <h2 className="t-mono dim">{col.title}</h2>
            <ul>
              {col.links.map((l) => {
                const external = l.href.startsWith("http")
                return (
                  <li key={l.label}>
                    {external ? (
                      <a href={l.href} target="_blank" rel="noreferrer">
                        {l.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link href={l.href}>{l.label}</Link>
                    )}
                  </li>
                )
              })}
              {col.title === t("footer.legal") && (
                <>
                  <li>
                    <CookieSettings className={styles.linkButton} />
                  </li>
                  <li>
                    <PrivacyChoices className={`${styles.linkButton} ${styles.choices}`} />
                  </li>
                </>
              )}
            </ul>
          </nav>
        ))}
      </div>

      <div className={styles.word} aria-hidden="true">
        Geneline<span>X</span>
      </div>

      <div className={styles.base}>
        <p className="t-small dim">
          © {year} GenelineX. {t("footer.rights")}
        </p>
        <ul className={styles.social} aria-label={t("footer.social")}>
          {SOCIAL.map((s) => (
            <li key={s.name}>
              <a href={s.href} target="_blank" rel="noreferrer" title={s.name}>
                <SocialIcon name={s.key} />
                <span className="sr-only">{s.name} (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
