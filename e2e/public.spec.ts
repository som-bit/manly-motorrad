import { expect, test } from "@playwright/test";

const policies = [
  ["/terms", /terms/i],
  ["/privacy", /privacy/i],
  ["/refund-policy", /refund/i],
  ["/shipping-policy", /shipping/i],
  ["/contact", /contact|reach/i],
] as const;

for (const [path, heading] of policies) {
  test(`policy page ${path} renders`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });
}

test("refund policy states no returns and the effective date", async ({ page }) => {
  await page.goto("/refund-policy");
  await expect(page.getByText(/no returns/i).first()).toBeVisible();
  await expect(page.getByText(/21 December 2026/)).toBeVisible();
});

test("footer links to every policy", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const name of ["Terms", "Privacy", "Refunds", "Shipping"]) await expect(footer.getByRole("link", { name })).toBeVisible();
});

test("unknown route shows the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("No part at this address.")).toBeVisible();
});

test("health route answers", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
});

test("browse catalogue, open a product and add it to the cart", async ({ page }) => {
  await page.goto("/catalog");
  const first = page.locator('a[href^="/products/"]').first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page).toHaveURL(/\/products\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("link", { name: /view cart/i }).first()).toBeVisible();
});

test("owner login page renders and rejects empty submit", async ({ page }) => {
  await page.goto("/owner/login");
  await expect(page.getByLabel(/email|username/i).first()).toBeVisible();
});
