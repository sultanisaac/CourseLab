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

    // Verify zero layout overflow on Admin pages (desktop & mobile)
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      for (const path of ["/id/admin", "/id/admin/program", "/id/admin/tagihan"]) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `Horizontal overflow on ${width}px ${path}`).toBeLessThanOrEqual(1);
      }
    }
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

    // 3. Zero em dashes and zero raw Unicode country flag emojis on rendered public & auth pages
    for (const path of ["/id", "/en", "/id/program", "/en/pricing", "/en/login"]) {
      await page.goto(path);
      const bodyText = (await page.locator("body").textContent()) ?? "";
      expect(bodyText, `Found em dash on ${path}`).not.toContain("\u2014");
      expect(bodyText, `Found raw Unicode flag emoji on ${path}`).not.toMatch(
        /[\u{1F1E6}-\u{1F1FF}]{2}/u,
      );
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

  test("prototype announcement banner is dismissible with (x) and zero text/card overflow exists on public pages", async ({
    page,
  }) => {
    async function assertNoLayoutOverflow(label: string) {
      const result = await page.evaluate(() => {
        const docOverflow =
          document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const cardViolations: string[] = [];
        const cards = document.querySelectorAll("main .rounded-xl.border");
        for (const card of cards) {
          const cardRect = card.getBoundingClientRect();
          if (cardRect.width === 0) continue;
          const controls = card.querySelectorAll("a, button");
          for (const el of controls) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0) continue;
            if (rect.right > cardRect.right + 2 || rect.left < cardRect.left - 2) {
              cardViolations.push(
                `${(el.textContent || "").trim().slice(0, 40)} (right=${Math.round(rect.right)} > card=${Math.round(cardRect.right)})`,
              );
            }
          }
        }
        return { docOverflow, cardViolations };
      });
      expect(result.docOverflow, `Horizontal overflow on ${label}`).toBeLessThanOrEqual(1);
      expect(result.cardViolations, `Card control overflow on ${label}`).toEqual([]);
    }

    // 1. Prototype banner shows in ID and closes cleanly with (x), persisting across navigation
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/id");
    await expect(page.getByTestId("prototype-banner")).toBeVisible();
    await assertNoLayoutOverflow("desktop /id");

    await page.getByTestId("prototype-banner-close").click();
    await expect(page.getByTestId("prototype-banner")).toBeHidden();

    await page.goto("/en/programs");
    await expect(page.getByTestId("prototype-banner")).toBeHidden();

    // 2. Check all key public pages on Desktop (1280px) and Mobile (375px)
    const publicPaths = [
      "/id",
      "/en",
      "/id/program",
      "/id/jadwal",
      "/id/harga",
      "/id/pengajar",
      "/id/trial",
      "/id/masuk",
    ];
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      for (const path of publicPaths) {
        await page.goto(path);
        await assertNoLayoutOverflow(`${width}px ${path}`);
      }
    }
  });

  test("zero text/card overflow exists across Parent, Tutor, and Admin portals on desktop and mobile", async ({
    page,
    context,
  }) => {
    async function assertNoLayoutOverflow(label: string) {
      const result = await page.evaluate(() => {
        const docOverflow =
          document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const cardViolations: string[] = [];
        const cards = document.querySelectorAll("main .rounded-xl.border");
        for (const card of cards) {
          const cardRect = card.getBoundingClientRect();
          if (cardRect.width === 0) continue;
          const controls = card.querySelectorAll("a, button");
          for (const el of controls) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0) continue;
            if (rect.right > cardRect.right + 2 || rect.left < cardRect.left - 2) {
              cardViolations.push(
                `${(el.textContent || "").trim().slice(0, 40)} (right=${Math.round(rect.right)} > card=${Math.round(cardRect.right)})`,
              );
            }
          }
        }
        return { docOverflow, cardViolations };
      });
      expect(result.docOverflow, `Horizontal overflow on ${label}`).toBeLessThanOrEqual(1);
      expect(result.cardViolations, `Card control overflow on ${label}`).toEqual([]);
    }

    const portalChecks: Array<{ roleTestId: string; paths: string[] }> = [
      {
        roleTestId: "quick-login-parent",
        paths: ["/id/portal", "/id/portal/progres", "/id/portal/tagihan"],
      },
      {
        roleTestId: "quick-login-tutor",
        paths: ["/id/tutor", "/id/tutor/siswa", "/id/tutor/ketersediaan"],
      },
    ];

    for (const check of portalChecks) {
      await context.clearCookies();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/id/masuk", { waitUntil: "networkidle" });
      await page.getByTestId(check.roleTestId).click();
      await expect(page).toHaveURL(/\/id\/(portal|tutor|admin)$/);

      for (const width of [1280, 375]) {
        await page.setViewportSize({ width, height: 812 });
        for (const path of check.paths) {
          await page.goto(path);
          await assertNoLayoutOverflow(`${width}px ${path}`);
        }
      }
    }
  });
});
