---
name: check
description: Run the storefront done-checklist (lint, types, build, diff review) before saying a task is finished.
disable-model-invocation: true
---
Run the storefront finish checklist and report results in a short table (check, pass/fail, note).

1. `git status` and `git diff --stat`: list changed files. Flag any `.env*`, `.next*` or `tsconfig.tsbuildinfo`.
2. `npx eslint` on each changed file, then `npm run lint`.
3. `npx tsc --noEmit`.
4. `npm run build`.
5. Scan the diff for: `fetch` inside components or pages instead of `src/lib/`, `any`, unneeded `"use client"`, hard-coded colours, missing loading/error/empty states, `NEXT_PUBLIC_` secrets, `localStorage` tokens, `dangerouslySetInnerHTML`.
6. Do not commit. End with "Ready to commit" or the list of what to fix.
