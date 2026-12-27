# BartarDigital Contracts

The OpenAPI file is the source of truth shared by API, Storefront, Admin and Seller teams.

```bash
pnpm install
pnpm lint:openapi
pnpm generate
pnpm typecheck
```

Breaking changes require a new API version or a documented deprecation window.
