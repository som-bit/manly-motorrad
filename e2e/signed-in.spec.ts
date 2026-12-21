import { expect, test, type Page } from "@playwright/test";

// These need real test accounts on the API you run against. Set E2E_CUSTOMER_LOGIN / E2E_CUSTOMER_PASSWORD
// and E2E_OWNER_LOGIN / E2E_OWNER_PASSWORD; the tests skip when they are not set. Never use production accounts.
const customer = { login: process.env.E2E_CUSTOMER_LOGIN, password: process.env.E2E_CUSTOMER_PASSWORD };
const owner = { login: process.env.E2E_OWNER_LOGIN, password: process.env.E2E_OWNER_PASSWORD };

async function signIn(page: Page, path: string, who: { login?: string; password?: string }) {
  await page.goto(path);
  await page.getByLabel(/email|username/i).first().fill(who.login ?? "");
  await page.getByLabel(/password/i).first().fill(who.password ?? "");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
}

test("customer: add to cart, sign in and reach the checkout payment step", async ({ page }) => {
  test.skip(!customer.login || !customer.password, "E2E_CUSTOMER_* not set");
  await page.goto("/catalog");
  await page.locator('a[href^="/products/"]').first().click();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await signIn(page, "/login?next=/checkout", customer);
  await expect.poll(() => new URL(page.url()).pathname).toBe("/checkout");
  await expect(page.getByRole("heading", { name: /checkout/i }).first()).toBeVisible();
  // Stops here: the Razorpay modal is the last step the suite covers.
});

test("owner: login shows the products list", async ({ page }) => {
  test.skip(!owner.login || !owner.password, "E2E_OWNER_* not set");
  await signIn(page, "/owner/login", owner);
  await page.goto("/admin/products");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main a[href^='/admin/products/']:not([href$='/new'])").first()).toBeVisible();
});
