import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Functions API behind /api/*: same origin, so sign-in cookies stay first-party.
// Read at build time; without it the local emulator is used (docs/env.md).
const api =
  process.env.FUNCTIONS_API_URL ?? 'http://127.0.0.1:5001/demo-stockbox/asia-southeast2/api';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Workspace packages ship TypeScript source.
  transpilePackages: ['@stockbox/ui'],
  // Only for infra/deploy-web.sh: a folder that runs without node_modules. `next start` needs it off.
  ...(process.env.STOCKBOX_STANDALONE ? { output: 'standalone' as const } : {}),
  // Test sites stay out of search engines; production sets STOCKBOX_ENV=prod.
  headers: async () =>
    process.env.STOCKBOX_ENV === 'prod'
      ? []
      : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }],
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/:path*` }],
};

export default withNextIntl(config);
