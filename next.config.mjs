import path from "node:path"
import { fileURLToPath } from "node:url"
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();
const root = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Render <title>/<meta> in the head for every visitor instead of streaming them
  // after load, so audits like Lighthouse see them in dev too (pages are static in prod).
  htmlLimitedBots: /.*/,
  sassOptions: {
    loadPaths: [path.join(root, "styles")],
  },
}

export default withNextIntl(nextConfig)
