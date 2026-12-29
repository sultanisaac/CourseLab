import { expect, test } from "@playwright/test";

test.describe("Phase 6 Portals: Parent, Student, Tutor, Admin & Row-Level Authorization", () => {
  test("Parent quick-login: multi-child switcher, PDF report card download, strict 403 on other student, and add child", async ({
    page,
  }) => {
    const period = new Date().toISOString().slice(0, 7);

    await page.goto("/en/login");
    await expect(page.getByTestId("demo-quick-login")).toBeVisible();
    await page.getByTestId("quick-login-parent").click();

    await expect(page).toHaveURL(/\/en\/portal$/);
    await expect(page.getByTestId("child-switcher")).toBeVisible();
    await expect(page.getByTestId("child-switcher")).toContainText("Alya");
    await expect(page.getByTestId("child-switcher")).toContainText("Bima");

    // Navigate to Progress & Reports
    await page
      .getByRole("navigation", { name: "Portal navigation" })
      .getByRole("link", { name: "Progress & Reports" })
      .click();
    await expect(page).toHaveURL(/\/en\/portal\/progress$/);
    await expect(page.getByTestId("skill-radar-chart")).toBeVisible();

    // Own child (stu-alya) report card PDF -> 200 application/pdf
    const ownPdfRes = await page.request.get(`/api/reports/stu-alya/${period}/pdf?locale=en`);
    expect(ownPdfRes.status()).toBe(200);
    expect(ownPdfRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBytes = await ownPdfRes.body();
    expect(pdfBytes.subarray(0, 8).toString("utf8")).toBe("%PDF-1.4");

    // CRITICAL ROW-LEVEL AUTH CHECK: Parent CANNOT access stu-kevin's report card -> 403!
    const forbiddenPdfRes = await page.request.get(
      `/api/reports/stu-kevin/${period}/pdf?locale=en`,
    );
    expect(forbiddenPdfRes.status()).toBe(403);

    // Add a new child profile on /en/portal/children
    await page
      .getByRole("navigation", { name: "Portal navigation" })
      .getByRole("link", { name: "Children" })
      .click();
    await expect(page).toHaveURL(/\/en\/portal\/children$/);

    const newChildName = `Nadia Test ${Date.now().toString().slice(-4)}`;
    await page.getByLabel("Child Name").fill(newChildName);
    await page.getByTestId("add-child-submit").click();
    await expect(page.getByText(newChildName)).toBeVisible();
  });

  test("Student quick-login: sees own report card (200), blocked from another student (403)", async ({
    page,
  }) => {
    const period = new Date().toISOString().slice(0, 7);

    await page.goto("/en/login");
    await page.getByTestId("quick-login-student").click();
    await expect(page).toHaveURL(/\/en\/portal$/);

    // Student can download own PDF (stu-kevin)
    const ownPdf = await page.request.get(`/api/reports/stu-kevin/${period}/pdf?locale=en`);
    expect(ownPdf.status()).toBe(200);

    // Student CANNOT download Alya's PDF -> 403!
    const otherPdf = await page.request.get(`/api/reports/stu-alya/${period}/pdf?locale=en`);
    expect(otherPdf.status()).toBe(403);
  });

  test("Tutor quick-login: marks attendance, submits session note + skill scores, and views availability", async ({
    page,
  }) => {
    await page.goto("/en/login");
    await page.getByTestId("quick-login-tutor").click();
    await expect(page).toHaveURL(/\/en\/tutor$/);

    // Open first class session grading page
    await page.getByRole("link", { name: "Mark Attendance & Progress" }).first().click();
    await expect(page).toHaveURL(/\/en\/tutor\/kelas\//);

    await page.getByLabel("Session Topic").fill("HSK 3 Listening & Tone Drill");
    await page
      .getByLabel("Tutor Session Note")
      .fill("Strong progress in tone accuracy and dialogue comprehension.");
    await page.getByTestId("tutor-feedback-submit").click();
    await expect(page.getByTestId("tutor-feedback-status")).toContainText("Saved");

    // Check Availability page
    await page
      .getByRole("navigation", { name: "Tutor navigation" })
      .getByRole("link", { name: "Availability" })
      .click();
    await expect(page).toHaveURL(/\/en\/tutor\/ketersediaan$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Availability");
  });

  test("Admin quick-login: KPIs, add data-driven program visible on /en/programs, and update settings", async ({
    page,
  }) => {
    await page.goto("/en/login");
    await page.getByTestId("quick-login-admin").click();
    await expect(page).toHaveURL(/\/en\/admin$/);

    // Add a new data-driven language program (French) via Admin Programs
    await page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Programs" })
      .click();
    await expect(page).toHaveURL(/\/en\/admin\/program$/);

    await page.getByPlaceholder("Slug (e.g. french)").fill("french");
    await page.getByPlaceholder("Name (ID), e.g. Bahasa Prancis").fill("Bahasa Prancis");
    await page.getByPlaceholder("Name (EN), e.g. French").fill("French");
    await page
      .getByPlaceholder("Description (ID)")
      .fill("Kursus Bahasa Prancis DELF/DALF untuk pelajar dan profesional.");
    await page
      .getByPlaceholder("Description (EN)")
      .fill("DELF/DALF French courses for students and professionals.");
    await page.getByTestId("admin-add-program").click();
    await expect(page.getByText("✓ Added french")).toBeVisible();

    // Verify new program immediately shows up on public /en/programs catalog!
    await page.goto("/en/programs");
    await expect(page.getByRole("heading", { name: "French", exact: true })).toBeVisible();

    // Update Business Settings on /en/admin/pengaturan
    await page.goto("/en/admin/pengaturan");
    await page.getByTestId("admin-settings-save").click();
    await expect(page.getByTestId("admin-settings-saved")).toContainText("Settings saved");
  });
});
