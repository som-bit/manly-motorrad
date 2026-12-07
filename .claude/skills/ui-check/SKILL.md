---
name: ui-check
description: Check a storefront page in a real browser with Playwright at desktop and mobile sizes.
argument-hint: "[path, e.g. /products/some-slug]"
disable-model-invocation: true
---
Check the page `$ARGUMENTS` on http://localhost:3015 (the dev server must already be running; if it is not, tell me and stop).

Use the Playwright MCP tools:
1. Open the page at 1440x900. Take a screenshot. Read console errors and failed network requests.
2. Resize to 390x844 (mobile). Screenshot again.
3. Tab through the interactive elements: is focus visible, is the order logical?
4. Compare with the Carbon Heritage design (brass, racing green, carbon surfaces).
5. Report a short list: broken things first, then layout/design issues, then accessibility. Suggest fixes but do not edit files unless I ask.
