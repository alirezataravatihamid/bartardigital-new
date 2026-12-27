# BartarDigital Storefront

Next.js 16 App Router storefront and publishing frontend. The design follows BartarDigital's orange/charcoal visual language, dense product sections, promotional blocks and editorial magazine structure.

```bash
cp .env.example .env.local
corepack enable
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Professional UI v17

The storefront now includes a modular professional presentation layer under `src/styles/v17/`.
It is loaded after the compatibility/v16 layers so existing commerce flows and API contracts remain intact while the visible UI is normalised.

Main improvements:

- refined desktop and mobile header/search/navigation
- upgraded home hero with quick shopping entry points
- unified typography, spacing, surfaces, borders and controls
- cleaner category, service, product, brand and magazine cards
- denser product listing/catalog layout with consistent responsive behaviour
- refined product detail, purchase area, content sections and footer
- mobile-first bottom navigation and compact storefront density

The project-local `scripts/source-integrity.mjs` keeps `pnpm dev` and `pnpm build` self-contained when this storefront is distributed without the original monorepo tooling.
