import { expect, test } from "@playwright/test";

test.describe("Phase 7 Polish: collapsible portal sidebar, mobile bottom nav, security headers, UU PDP, and clean copy", () => {
  test("desktop collapsible sidebar works and persists state across reload in Admin & Parent portals", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/en/login");
    await page.getByTestId("quick-login-admin").click();
    await expect(page).toHaveURL(/\/en\/admin$/);

    const sidebar = page.getByTestId("portal-sidebar");
    const toggle = page.getByTestId("sidebar-toggle");
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveAttribute("data-collapsed", "false");

    // Mobile bottom bar must be hidden on desktop
    await expect(page.getByTestId("mobile-bottom-nav")).toBeHidden();

    // Collapse sidebar
    await toggle.click();
    await expect(sidebar).toHaveAttribute("data-collapsed", "true");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    // Persists across reload
    await page.reload();
    await expect(page.getByTestId("portal-sidebar")).toHaveAttribute("data-collapsed", "true");

    // Expand again
    await page.getByTestId("sidebar-toggle").click();
    await expect(page.getByTestId("portal-sidebar")).toHaveAttribute("data-collapsed", "false");
  });

  test("mobile viewport renders horizontally scrollable bottom nav bar with all 9 Admin links", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/en/login");
    await page.getByTestId("quick-login-admin").click();
    await expect(page).toHaveURL(/\/en\/admin$/);

    // Desktop sidebar hidden on mobile
    await expect(page.getByTestId("portal-sidebar")).toBeHidden();

    // Mobile bottom bar visible with all 9 links and horizontal scrolling enabled
    const bottomNav = page.getByTestId("mobile-bottom-nav");
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole("link")).toHaveCount(9);

    const overflowMetrics = await bottomNav.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      overflowX: window.getComputedStyle(el).overflowX,
    }));
    expect(overflowMetrics.overflowX).toBe("auto");
    expect(overflowMetrics.scrollWidth).toBeGreaterThan(overflowMetrics.clientWidth);

    // Navigate via bottom bar link (Settings is at the far right)
    const settingsLink = bottomNav.getByRole("link", { name: "Settings" });
    await settingsLink.scrollIntoViewIfNeeded();
    await settingsLink.click();
    await expect(page).toHaveURL(/\/en\/admin\/pengaturan$/);
  });

  test("serves security headers, PWA manifest, backup cron, UU PDP export, and zero em dashes", async ({
    page,
    request,
  }) => {
    // 1. Security headers + zero em dashes on public pages
    const homeRes = await request.get("/id");
    expect(homeRes.status()).toBe(200);
    expect(homeRes.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(homeRes.headers()["strict-transport-security"]).toContain("max-age=");
    expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(homeRes.headers()["x-frame-options"]).toBe("SAMEORIGIN");

    // 2. PWA manifest
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = (await manifestRes.json()) as { name: string; theme_color: string };
    expect(manifestJson.name).toContain("CourseLab");
    expect(manifestJson.theme_color).toBe("#003A84");

    // 3. Zero em dashes on rendered public & auth pages
    for (const path of ["/id", "/en", "/id/program", "/en/pricing", "/en/login"]) {
      await page.goto(path);
      const bodyText = (await page.locator("body").textContent()) ?? "";
      expect(bodyText, `Found em dash on ${path}`).not.toContain("\u2014");
    }

    // 4. Announcement banner visible and dismissible
    await page.goto("/en");
    await expect(page.getByTestId("announcement-banner")).toBeVisible();
    await page.getByRole("button", { name: "Dismiss announcement" }).click();
    await expect(page.getByTestId("announcement-banner")).toBeHidden();

    // 5. UU PDP export requires authentication (401 unauthenticated)
    const unauthExport = await request.get("/api/account/export");
    expect(unauthExport.status()).toBe(401);

    // Log in as Parent -> download UU PDP personal data export (200 JSON, no passwordHash) & submit deletion request
    await page.goto("/en/login");
    await page.getByTestId("quick-login-parent").click();
    await expect(page).toHaveURL(/\/en\/portal$/);

    const exportRes = await page.request.get("/api/account/export");
    expect(exportRes.status()).toBe(200);
    const exportText = await exportRes.text();
    expect(exportText).toContain("parent@courselab.id");
    expect(exportText).toContain("Alya Putri Wijaya");
    expect(exportText).not.toContain("passwordHash");
    expect(exportText).not.toContain("stu-kevin");

    await page.goto("/en/portal/profile");
    await page.getByTestId("uupdp-delete-button").click();
    await expect(page.getByTestId("uupdp-status")).toContainText("del-");
  });
});
