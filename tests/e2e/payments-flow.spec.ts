import { expect, test } from "@playwright/test";

test.describe("Phase 5 Xendit payments, webhooks, discounts, PDF receipts, and manual payments", () => {
  test("full test-mode flow: enroll -> QRIS simulated -> locale-preserving redirect -> PDF receipt -> sibling discount VA -> duplicate webhook harmless -> admin manual payment", async ({
    page,
    request,
  }) => {
    const email = `e2e.billing.${Date.now()}@example.com`;
    const password = "BillingPass123";

    // 1. Register & verify Parent account in English
    await page.goto("/en/register");
    await page.getByLabel("Full Name").fill("Billing Parent");
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("081234567890");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create Account" }).click();
    await expect(page.getByTestId("register-success")).toBeVisible();

    const verifyHref = await page.getByTestId("dev-verify-link").getAttribute("href");
    await page.goto(verifyHref ?? "");
    await expect(page.getByTestId("verify-success")).toBeVisible();

    // 2. Log in -> go to /en/portal/invoices
    await page.goto("/en/login");
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/en\/portal$/);

    await page
      .getByRole("navigation", { name: "Portal navigation" })
      .getByRole("link", { name: "Invoices" })
      .click();
    await expect(page).toHaveURL(/\/en\/portal\/invoices$/);

    // 3. Enroll Child 1 -> lands on Xendit Simulator -> Pay via QRIS -> returns to /en/portal/invoices!
    await page.getByTestId("enroll-student-input").fill("Alya Child");
    await page.getByTestId("enroll-submit-button").click();

    await expect(page).toHaveURL(/\/en\/checkout-simulator\/xnd_sim_/);
    await page.waitForLoadState("networkidle");
    const simUrl = new URL(page.url());
    const firstInvoiceId = simUrl.searchParams.get("invoice") ?? "";
    expect(firstInvoiceId).toMatch(/^inv-/);

    await page.getByTestId("sim-pay-qris").click();

    // §5.3 item 4: Payment redirect preserves user's chosen English locale!
    await expect(page).toHaveURL(
      new RegExp(`/en/portal/invoices\\?invoice=${firstInvoiceId}&status=success$`),
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("payment-verified-banner")).toBeVisible();
    await expect(page.getByTestId(`invoice-status-${firstInvoiceId}`)).toContainText("Paid");

    // Download official PDF receipt using the logged-in browser context
    const receiptRes = await page.request.get(`/api/invoices/${firstInvoiceId}/receipt`);
    expect(receiptRes.status()).toBe(200);
    expect(receiptRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBuffer = await receiptRes.body();
    expect(pdfBuffer.subarray(0, 8).toString("utf8")).toBe("%PDF-1.4");

    // 4. Enroll Child 2 -> automatic 10% Sibling Discount -> Pay via BCA VA!
    await page.waitForLoadState("networkidle");
    await page.getByTestId("enroll-program-select").selectOption("japanese");
    await page.getByTestId("enroll-student-input").fill("Bima Sibling");
    await page.getByTestId("enroll-submit-button").click();

    await expect(page).toHaveURL(/\/en\/checkout-simulator\/xnd_sim_/);
    await page.waitForLoadState("networkidle");
    const secondInvoiceId = new URL(page.url()).searchParams.get("invoice") ?? "";
    await page.getByTestId("sim-pay-va").click();

    await expect(page).toHaveURL(
      new RegExp(`/en/portal/invoices\\?invoice=${secondInvoiceId}&status=success$`),
    );
    await expect(page.getByTestId(`invoice-status-${secondInvoiceId}`)).toContainText("Paid");
    await expect(page.getByTestId(`invoice-discount-${secondInvoiceId}`)).toContainText(
      "Sibling Discount",
    );

    // 5. Verify Xendit webhook endpoint directly: bad token -> 401; duplicate PAID -> 200 harmless
    const unauthWebhook = await request.post("/api/webhooks/xendit", {
      headers: { "x-callback-token": "invalid-secret" },
      data: {
        id: "xnd_fake",
        external_id: firstInvoiceId,
        status: "PAID",
        amount: 850000,
      },
    });
    expect(unauthWebhook.status()).toBe(401);

    const dupWebhook = await request.post("/api/webhooks/xendit", {
      headers: { "x-callback-token": "local_dev_xendit_webhook_token" },
      data: {
        id: "xnd_dup_test",
        external_id: firstInvoiceId,
        status: "PAID",
        amount: 850000,
      },
    });
    expect(dupWebhook.status()).toBe(200);
    const dupJson = (await dupWebhook.json()) as { ok: boolean; data: { duplicate: boolean } };
    expect(dupJson.ok).toBe(true);
    expect(dupJson.data.duplicate).toBe(true);

    // 6. Create a 3rd unpaid invoice, then log in as Admin and mark it Paid Manually with audit note
    await page.waitForLoadState("networkidle");
    await page.getByTestId("enroll-program-select").selectOption("korean");
    await page.getByTestId("enroll-student-input").fill("Citra Manual");
    await page.getByTestId("enroll-submit-button").click();
    await expect(page).toHaveURL(/\/en\/checkout-simulator\/xnd_sim_/);
    const thirdInvoiceId = new URL(page.url()).searchParams.get("invoice") ?? "";

    // Log out parent and log in as seeded Admin
    await page.goto("/en/portal");
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/en\/login$/);

    await page.getByLabel("Email Address").fill("admin@courselab.id");
    await page.getByLabel("Password").fill("CourseLabAdmin123!");
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/en\/admin$/);

    await page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Invoices" })
      .click();
    await expect(page).toHaveURL(/\/en\/admin\/tagihan$/);

    await page.getByTestId(`manual-note-${thirdInvoiceId}`).fill("Cash received at Kemang desk");
    await page.getByTestId(`mark-paid-${thirdInvoiceId}`).click();
    await expect(page.getByTestId(`admin-invoice-status-${thirdInvoiceId}`)).toContainText("Paid");
  });
});
