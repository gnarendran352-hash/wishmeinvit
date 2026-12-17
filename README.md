# WishMeInvites

WishMeInvites is a Next.js application for discovering wedding invitation templates, customizing them in a browser-based editor, previewing cards, collecting RSVPs, and sending invitations through WhatsApp. The app is configured for static export and can be deployed to Firebase Hosting or any static host.

## Features

- Template gallery with categories, search, previews, and responsive carousels
- Browser-based invitation editor powered by Fabric.js with PNG/JPG/PDF export
- Wedding website, e-invite, and card preview pages
- WhatsApp invite flow with CSV contact parsing, phone normalization, and bulk message links
- RSVP collection backed by Firebase/Supabase integrations
- Cashfree payment integration with demo, sandbox, and live modes
- Admin area for managing templates and pages
- SEO metadata, sitemap, robots.txt, web app manifest, and JSON-LD structured data
- Security headers and long-lived caching rules for Firebase Hosting

## Tech Stack

- Next.js 16 (App Router, static export)
- React 19 and TypeScript
- Tailwind CSS v4 and Framer Motion
- Fabric.js, jsPDF, and html2canvas for invitation editing/export
- Firebase and Supabase for data and hosting
- Cashfree for payments
- Node.js built-in test runner for unit tests

## Getting Started

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Create `.env.local` locally. Do not commit real credentials.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL used for metadata, sitemap, and canonical links |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `NEXT_PUBLIC_PAYMENT_MODE` | `demo`, `cashfree_test`, or `cashfree_live` (defaults to `demo`) |
| `CASHFREE_APP_ID_SANDBOX` / `CASHFREE_SECRET_KEY_SANDBOX` | Cashfree sandbox credentials |
| `CASHFREE_APP_ID_PRODUCTION` / `CASHFREE_SECRET_KEY_PRODUCTION` | Cashfree production credentials |
| `APP_ENVIRONMENT` | `sandbox` or `production` |
| `FIREBASE_PROJECT_ID` | Firebase Admin project ID |
| `FIREBASE_CLIENT_EMAIL` | Firebase Admin service account email |
| `FIREBASE_PRIVATE_KEY` | Firebase Admin service account private key |

Template upload scripts use `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` from the environment.

## Scripts

```bash
npm run dev        # Start development server
npm run build      # Build static export into out/
npm run start      # Serve the production build
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript checks
npm test           # Run unit tests with node:test
```

## Project Structure

```text
src/
  app/          App Router pages, metadata routes, error boundaries
  components/   Shared UI and checkout components
  context/      React context providers
  hooks/        Reusable hooks
  lib/          Business logic: validation, Cashfree, WhatsApp, export, site config
  services/     External service integrations
  utils/        Utility helpers
scripts/        Template inspection and upload scripts
tests/          Unit tests for shared libraries
firebase-functions/  Cloud Functions (if deployed separately)
```

## Testing

```bash
npm test
npm run typecheck
```

Unit tests cover validation sanitizers and WhatsApp CSV parsing/phone normalization.

## Deployment

### Firebase Hosting

```bash
npm run build
npx firebase-tools deploy --only hosting
```

`firebase.json` maps `out/` as the public directory, defines rewrites for card/share/editor/admin/template routes, and applies security and cache headers.

### Other Static Hosts

Because `next.config.ts` uses `output: "export"`, the generated `out/` directory can be deployed to Vercel, Netlify, Cloudflare Pages, or any static file server. Ensure SPA/rewrite rules match the routes configured in `firebase.json`.

## License

Private project. All rights reserved.
