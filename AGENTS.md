# Manly Motorrad storefront

This is the Next.js storefront for Manly Motorrad’s carbon-fibre motorcycle parts. The PR base is `master`. The Express API (`manly_motorrad_backend`) lives in a separate repository.

## How to work

- **Respect tool and execution boundaries:** Follow the task prompt’s execution rules first. When a task specifies file-reading and editing only, do not run shell commands, installs, lint, type checks, builds, local servers, browser checks, API requests, or Git commands—I will run them.
- **Stay code-only by default:** Put work in storefront source files (`src/`). Do not create standalone docs, plan files, or prose handoffs unless asked.
- **Preserve existing work:** Do not overwrite unrelated edits, untracked source, or credited product photos. Do not create/switch branches, commit, push, or open PRs without explicit approval.
- **Reuse existing components and styling:** Build on `CustomerOnly`, `useCustomerResource`, `ApiFeedback`, and `ActionConfirmation` (`src/components/customer-resource.tsx`), `StatePanel` and `LoadingRows` (`src/components/storefront-state.tsx`), UI primitives under `src/components/ui/`, and the existing dark carbon surfaces, brass actions, and the tokens and typography in `src/styles/` (`tokens.css`, `base.css`). Keep interactive flows accessible with visible focus, inline errors, polite status announcements, and distinct loading and retry states.
- **Keep API proxies and contracts strict:** Add only explicitly requested routes to the same-origin proxy allowlists (such as `src/app/api/users/[...path]/route.ts`) using `forwardedApiHeaders` and `forwardedApiResponse` (`src/lib/api/proxy.ts`), `requestApi`/`AuthError` (`src/lib/api/client.ts`), `signInDestination` (`src/lib/auth.ts`), and strict response parsers (`src/lib/api/customer.ts`). Never expose server-only upstream origins or secrets via `NEXT_PUBLIC_*`. Ask before breaking an existing contract or changing scope.
- **Keep tracing and logs safe:** Use `startRequestTrace` (`src/lib/request-trace.ts`, requiring `MANLY_DEBUG=1`) on the server and `logBrowserEvent`/`fetchBrowserApi` (`src/lib/api/browser.ts`, requiring `NEXT_PUBLIC_MANLY_DEBUG=1`) in the browser, propagating `X-Request-Id` (`src/lib/request-id.ts`) and suppressing debug output in production. Never log PII, address IDs, names, phone numbers, PIN codes, cart contents, cookies, tokens, credentials, full URLs, query parameters, or request/response bodies.
- **Ask before high-risk actions:** Never run destructive changes, hosted deployments, changes to real accounts, or external communications without explicit approval. If blocked by permissions or missing requirements, state the exact blocker concisely and complete any independent in-scope edits.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
