# Manly Motorrad storefront

This is the Next.js storefront for Manly Motorrad’s carbon-fibre
motorcycle parts. The PR base is `master`.

## How to work

- Treat my task request as approval for the full in-scope batch.
  Inspect the worktree, read relevant source, edit, run lint and builds,
  start or reuse local review servers, test in the browser, and fix
  regressions without pausing for approval between steps.
- Give a short progress update for substantial work, then continue.
  Make reasonable, reversible implementation decisions yourself and
  mention decisions that affect my review in the handoff.
- Work on a feature branch. Preserve my existing edits, untracked
  source, and credited product photos. Reuse the current components
  and storefront conventions.
- Coordinate endpoint, payload, and response details directly with the
  backend agent. Implement additive API work explicitly requested by
  the task. Ask me when a proposed change breaks an existing contract
  or requires a product decision outside the agreed scope.
- Verify UI work in the browser against the local API. For owner flows,
  check both the owner action and what a signed-out customer sees.
  Leave a working local URL and report what you verified. If browser
  access is blocked, do the available HTTP checks and identify the
  browser checks that still need review.
- Ask before destructive changes, hosted deployment, changes to real
  accounts, or external communications. Get my approval before
  committing, pushing, or opening a PR. I review and merge.
- If a tool or sandbox requires permission, explain the actual blocker
  and continue any independent work while waiting.