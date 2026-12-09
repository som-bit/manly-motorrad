# Storefront request tracing

The Next.js storefront renders the pages customers and the owner use. It calls the Express API for catalog data and server-side session checks. The browser uses the storefront's own API routes for account operations and product publishing. Express verifies authorization and reads or writes MongoDB.

## Run locally

Start the backend from its project directory. The disposable database is recreated when the demo restarts.

```zsh
export PATH="/usr/local/bin:$PATH"
MANLY_DEBUG=1 npm run account:demo
```

Start the storefront from its project directory.

```zsh
export PATH="/usr/local/bin:$PATH"
MANLY_DEBUG=1 NEXT_PUBLIC_MANLY_DEBUG=1 CATALOG_MODE=api \
  API_UPSTREAM_ORIGIN=http://127.0.0.1:8002 \
  CATALOG_API_BASE_URL=http://127.0.0.1:8002 \
  npm run dev -- --port 3013
```

| Environment variable | Scope |
| --- | --- |
| `MANLY_DEBUG=1` | Enables structured development logs in the Next.js terminal. |
| `NEXT_PUBLIC_MANLY_DEBUG=1` | Enables development logs for browser account and publish requests. Browser DevTools may require enabling the **Verbose** level. Restart Next.js after changing the flag. |
| `NODE_ENV=production` | Disables both storefront debug outputs even if the flags are set. Production still sends request IDs. |

## Follow a request

1. Open <http://localhost:3013/catalog>. The Next.js terminal shows `catalog.list` when API mode fetches data. Clicking a product adds a `catalog.detail` trace.
2. Open <http://localhost:3013/owner/login> and sign in using the disposable owner account described in the backend development guide. Find `auth.login` in the terminal or find the login request in browser DevTools. An `auth.me` 401 is normal for a guest.
3. Copy the login response's `X-Request-Id` from DevTools. Find that ID in the Next.js and Express logs. The logs show the operation, HTTP status, and duration. A network failure can leave the browser without a response ID.
4. Submit a test product through the workshop. The storefront uses one request ID for its owner-session precheck and for the publish request. The catalog and image requests that follow have their own IDs.

| Flow | Storefront source | API call |
| --- | --- | --- |
| Catalog pages | `src/app/catalog/page.tsx`, `src/app/products/[slug]/page.tsx`, `src/lib/api/catalog.ts` | `GET /api/catalog/products`, `GET /api/catalog/products/:slug` |
| Sign-in and profile | `src/lib/api/client.ts`, `src/app/api/users/[...path]/route.ts` | `POST /api/users/login`, `GET /api/users/me`, `PATCH /api/users/me` |
| Server-side session | `src/lib/api/session.ts` | `GET /api/users/me` |
| Owner product create | `src/features/owner/owner-product-create.tsx`, `src/app/api/owner/[...path]/route.ts` | `POST /api/owner/products` |
| Public image | `src/app/api/catalog/products/[slug]/image/route.ts` | `GET /api/catalog/products/:slug/image` |

The storefront accepts a UUIDv4 request ID or generates one. Each log record contains only structured request metadata. Cookies, headers other than the request ID, credentials, URLs, search parameters, and request and response bodies stay out of the custom logs. The built-in Next.js terminal output is separate.
