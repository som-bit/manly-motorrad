import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Load the storefront's TypeScript and path aliases without a Next.js server.
const loader = `
  import { readFile } from 'node:fs/promises';
  import ts from ${JSON.stringify(import.meta.resolve("typescript"))};
  export async function resolve(specifier, context, nextResolve) {
    const path = specifier.startsWith('@/')
      ? new URL('../src/' + specifier.slice(2) + '.ts', ${JSON.stringify(import.meta.url)}).href
      : specifier;
    return nextResolve(path, context);
  }
  export async function load(url, context, nextLoad) {
    if (!url.endsWith('.ts')) return nextLoad(url, context);
    const source = await readFile(new URL(url), 'utf8');
    return { format: 'module', shortCircuit: true, source: ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext }
    }).outputText };
  }
`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, import.meta.url);

const { parseCheckoutQuote } = await import("@/lib/api/customer");
const { requestCheckoutQuote } = await import("@/lib/api/checkout");

const quoted = { status: "quoted", reason: null, currency: "INR", subtotalPaise: 100000, shippingPaise: 5000, totalPaise: 105000 };
const unavailable = { ...quoted, status: "unavailable", reason: "destination_not_serviceable", shippingPaise: null, totalPaise: null };
const additions = { discountPaise: 0, coupon: null };
const coupon = { code: "RIDE10", kind: "percent", value: 10, description: null };

// Evaluate the component's own payment predicates against the parsed quote.
const checkoutSource = readFileSync(new URL("../src/features/checkout/checkout-review.tsx", import.meta.url), "utf8");
const checkoutFile = ts.createSourceFile("checkout-review.tsx", checkoutSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const review = checkoutFile.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === "CheckoutReview");
const gateNames = ["blocked", "cartReason", "paymentReview", "paymentBlockedByAddress", "paymentConfigurationError", "mayStartPayment"];
const gateStatements = review.body.statements.filter((node) => ts.isVariableStatement(node) &&
  node.declarationList.declarations.some(({ name }) => ts.isIdentifier(name) && gateNames.includes(name.text)));
assert.equal(gateStatements.length, gateNames.length);
const paymentGate = gateStatements.map((node) => node.getText(checkoutFile)).join("\n") + "\nBoolean(mayStartPayment);";

for (const quote of [quoted, unavailable]) {
  for (const format of ["legacy", "current"]) {
    test(`${format} ${quote.status} quote reaches the existing payment gate`, async (t) => {
      const payload = format === "current" ? { ...quote, ...additions } : quote;
      const fetch = t.mock.method(globalThis, "fetch", () => Response.json({ success: true, statusCode: 200, data: payload }));
      const result = await requestCheckoutQuote("000000000000000000000001");
      assert.equal(fetch.mock.calls[0].arguments[0], "/api/users/me/checkout/quote");
      assert.equal(result.error, undefined);
      assert.deepEqual(result.quote, { ...quote, ...additions });

      const selected = { id: "000000000000000000000001" };
      const cartData = { items: [{ status: "available" }] };
      const ready = { quote: result.quote, cartData, orders: { data: [] }, selected,
        inputs: { address: selected, cart: cartData }, paymentIssue: undefined };
      assert.equal(runInNewContext(paymentGate, ready), quote.status === "quoted");
      assert.equal(runInNewContext(paymentGate, { ...ready, orders: {} }), false);
    });
  }
}

test("accepts both documented applied coupon kinds without changing the quote returned to the UI", () => {
  const discounted = { ...quoted, totalPaise: 95000 };
  for (const applied of [coupon, { ...coupon, kind: "fixed", value: 10000, description: "Test offer" }]) {
    const payload = { ...discounted, discountPaise: 10000, coupon: applied };
    assert.deepEqual(parseCheckoutQuote(payload), payload);
  }
});

test("rejects malformed required fields in both formats", () => {
  for (const extra of [{}, additions]) {
    for (const patch of [{ currency: "USD" }, { status: "pending" }, { reason: "empty_cart" },
      { subtotalPaise: -1 }, { shippingPaise: null }, { totalPaise: "105000" }]) {
      assert.throws(() => parseCheckoutQuote({ ...quoted, ...extra, ...patch }));
    }
    for (const patch of [{ reason: null }, { reason: "unknown" }, { shippingPaise: 0 }, { totalPaise: 0 }]) {
      assert.throws(() => parseCheckoutQuote({ ...unavailable, ...extra, ...patch }));
    }
    assert.throws(() => parseCheckoutQuote({ ...quoted, ...extra, totalPaise: undefined }));
  }
});

test("rejects incomplete additions, extra fields and malformed discount or coupon values", () => {
  for (const payload of [
    { ...quoted, discountPaise: 0 }, { ...quoted, coupon: null },
    { ...quoted, discountPaise: 0, unexpected: null }, { ...quoted, ...additions, unexpected: null },
    ...[-1, 0.5, "0", Number.MAX_SAFE_INTEGER + 1].map((discountPaise) => ({ ...quoted, ...additions, discountPaise })),
    ...[[], false, {}, { ...coupon, code: 10 }, { ...coupon, kind: "other" }, { ...coupon, value: 0 },
      { ...coupon, value: 101 }, { ...coupon, kind: "fixed", value: 1.5 }, { ...coupon, description: false },
      { ...coupon, description: undefined }, { ...coupon, unexpected: null }].map((coupon) => ({ ...quoted, discountPaise: 10000, coupon })),
  ]) {
    assert.throws(() => parseCheckoutQuote(payload));
  }
});
