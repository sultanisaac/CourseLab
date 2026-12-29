import { expect, test } from "@playwright/test";

test.describe("i18n persistence and core navigation (§5.3)", () => {
  test("redirects locale-less root '/' to default Indonesian '/id'", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/id$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Belajar Bahasa Asing & Bimbel",
    );
    await expect(page.getByTestId("whatsapp-button")).toHaveAttribute("href", /Halo%20CourseLab/);
  });

  test("preserves EN locale across Home -> Programs -> Language Detail -> Schedule -> Trial -> Pricing -> Login -> Portal", async ({
    page,
  }) => {
    await page.goto("/id");
    await expect(page.locator("html")).toHaveAttribute("lang", "id");

    // Switch to English on Home
    await page.getByTestId("locale-switch-en").first().click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Structured Foreign Language & Tutoring",
    );
    await expect(page.getByTestId("whatsapp-button")).toHaveAttribute("href", /Hello%20CourseLab/);

    // Home -> Programs
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Programs" })
      .click();
    await expect(page).toHaveURL(/\/en\/programs$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("All CourseLab Programs");

    // Programs -> Language Detail (Mandarin)
    await page.locator('a[href="/en/programs/languages/mandarin"]').first().click();
    await expect(page).toHaveURL(/\/en\/programs\/languages\/mandarin$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Mandarin Chinese Course");

    // Language Detail -> Schedule
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Schedule" })
      .click();
    await expect(page).toHaveURL(/\/en\/schedule$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Group Class Schedule");

    // Schedule -> Trial
    await page.getByRole("link", { name: "Book Free Trial" }).first().click();
    await expect(page).toHaveURL(/\/en\/trial(\?|$)/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Book a Free Trial Class");

    // Trial -> Pricing
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Pricing" })
      .click();
    await expect(page).toHaveURL(/\/en\/pricing$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Monthly Packages & Pricing",
    );
    await expect(page.getByText(/IDR 850,000/)).toBeVisible();

    // Pricing -> Login
    await page.getByRole("banner").getByRole("link", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/en\/login$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Log In to CourseLab");

    // Visiting protected /en/portal while logged out redirects back to /en/login (locale preserved!)
    await page.goto("/en/portal");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fportal$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("persists EN preference in NEXT_LOCALE cookie when reopening '/' in a new tab", async ({
    context,
  }) => {
    const firstTab = await context.newPage();
    await firstTab.goto("/id");
    await firstTab.getByTestId("locale-switch-en").first().click();
    await expect(firstTab).toHaveURL(/\/en$/);
    await expect
      .poll(async () => {
        const cookies = await context.cookies();
        return cookies.find((c) => c.name === "NEXT_LOCALE")?.value;
      })
      .toBe("en");
    await firstTab.close();

    // Open a brand new tab and visit "/"
    const secondTab = await context.newPage();
    await secondTab.goto("/");
    await expect(secondTab).toHaveURL(/\/en$/);
    await expect(secondTab.locator("html")).toHaveAttribute("lang", "en");
    await secondTab.close();
  });

  test("preserves query string when switching locale on /id/jadwal?bahasa=korean", async ({
    page,
  }) => {
    await page.goto("/id/jadwal?bahasa=korean");
    await expect(page.getByTestId("active-schedule-filter")).toContainText("korean");

    await page.getByTestId("locale-switch-en").first().click();
    await expect(page).toHaveURL(/\/en\/schedule\?bahasa=korean$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("active-schedule-filter")).toContainText("korean");

    // Switch back to Indonesian and ensure query string is still preserved
    await page.getByTestId("locale-switch-id").first().click();
    await expect(page).toHaveURL(/\/id\/jadwal\?bahasa=korean$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
  });

  test("renders 404 page in the active locale", async ({ page }) => {
    const enRes = await page.goto("/en/non-existent-route-xyz");
    expect(enRes?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Page Not Found");

    const idRes = await page.goto("/id/halaman-tidak-ditemukan-xyz");
    expect(idRes?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Halaman Tidak Ditemukan");
  });
});
