import { expect, test } from "@playwright/test";

test.describe("Phase 3 authentication end-to-end flows", () => {
  test("redirects unauthenticated users from protected routes preserving active locale", async ({
    page,
  }) => {
    await page.goto("/id/portal");
    await expect(page).toHaveURL(/\/id\/masuk\?next=%2Fid%2Fportal$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");

    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fadmin$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("complete register -> verify -> login -> portal -> role guard -> logout -> password reset flow", async ({
    page,
  }) => {
    const uniqueEmail = `e2e.parent.${Date.now()}@example.com`;
    const initialPassword = "CoursePass123";
    const updatedPassword = "NewCoursePass99";

    // 1. Register on /en/register
    await page.goto("/en/register");
    await page.getByLabel("Full Name").fill("E2E Parent User");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("081234567890");
    await page.getByLabel("Password").fill(initialPassword);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create Account" }).click();

    await expect(page.getByTestId("register-success")).toBeVisible();
    const verifyHref = await page.getByTestId("dev-verify-link").getAttribute("href");
    expect(verifyHref).toContain("/en/verify-email?token=");

    // 2. Trying to log in before email verification is blocked
    await page.goto("/en/login");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("Password").fill(initialPassword);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page.getByTestId("auth-error")).toContainText("verify your email");

    // 3. Verify email via single-use token
    await page.goto(verifyHref ?? "");
    await expect(page.getByTestId("verify-success")).toBeVisible();

    // Reusing the token fails cleanly
    await page.goto(verifyHref ?? "");
    await expect(page.getByTestId("verify-error")).toBeVisible();

    // 4. Log in with verified credentials -> redirects to /en/portal
    await page.goto("/en/login");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("Password").fill(initialPassword);
    await page.getByRole("button", { name: "Log In" }).click();

    await expect(page).toHaveURL(/\/en\/portal$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Welcome back, E2E Parent User!",
    );
    await expect(page.getByTestId("header-portal-link")).toContainText("E2E Parent User");

    // 5. Role guard: Parent attempting /en/admin is redirected back to /en/portal
    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/portal$/);

    // 6. Log out -> redirected to /en/login and /en/portal is blocked again
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/en\/login$/);

    await page.goto("/en/portal");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fportal$/);

    // 7. Forgot password -> Reset password -> Login with new password
    await page.goto("/en/forgot-password");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByRole("button", { name: "Send Reset Link" }).click();
    await expect(page.getByTestId("forgot-success")).toBeVisible();

    const resetHref = await page.getByTestId("dev-reset-link").getAttribute("href");
    expect(resetHref).toContain("/en/reset-password?token=");

    await page.goto(resetHref ?? "");
    await page.getByLabel("Password", { exact: true }).fill(updatedPassword);
    await page.getByLabel("Confirm Password").fill(updatedPassword);
    await page.getByRole("button", { name: "Save New Password" }).click();
    await expect(page.getByTestId("reset-success")).toBeVisible();

    // Log in with updated password
    await page.goto("/en/login");
    await page.getByLabel("Email Address").fill(uniqueEmail);
    await page.getByLabel("Password").fill(updatedPassword);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/en\/portal$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E Parent User");
  });
});
