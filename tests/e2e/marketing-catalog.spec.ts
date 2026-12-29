import { expect, test } from "@playwright/test";

test.describe("Phase 2 marketing site, filters, contact form, and SEO", () => {
  test("filters programs by category and preserves filter across locale toggle", async ({
    page,
  }) => {
    await page.goto("/id/program");
    await expect(page.getByTestId("program-count")).toContainText("12");

    await page
      .getByTestId("program-filters")
      .getByRole("link", { name: "Bimbel", exact: true })
      .click();
    await expect(page).toHaveURL(/\/id\/program\?category=bimbel$/);
    await expect(page.getByTestId("program-count")).toContainText("5");

    // Toggle to English while preserving query param
    await page.getByTestId("locale-switch-en").first().click();
    await expect(page).toHaveURL(/\/en\/programs\?category=bimbel$/);
    await expect(page.getByTestId("program-count")).toContainText("5");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("All CourseLab Programs");
  });

  test("renders language detail, Bimbel detail, and schedule multi-filters", async ({ page }) => {
    // Japanese detail in English
    await page.goto("/en/programs/languages/japanese");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Japanese Course");
    await expect(page.getByText("JLPT N5").first()).toBeVisible();
    await expect(page.getByText("Sensei Kenji Sato")).toBeVisible();
    const courseLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(courseLd).toContain('"@type":"Course"');

    // UTBK-SNBT Bimbel detail in Indonesian
    await page.goto("/id/program/bimbel/utbk-snbt");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("UTBK-SNBT");
    await expect(page.getByText("Penalaran Matematika")).toBeVisible();

    // Schedule online + mandarin filter
    await page.goto("/en/schedule?bahasa=mandarin&mode=online");
    await expect(page.getByTestId("schedule-count")).toContainText("1");
    await expect(page.getByText("HSK 3")).toBeVisible();
  });

  test("renders pricing comparison table, tutors directory + profile, branches, testimonials, blog, about, FAQ, and legal pages", async ({
    page,
  }) => {
    // Pricing
    await page.goto("/en/pricing");
    await expect(page.getByRole("heading", { name: "Class Format Comparison" })).toBeVisible();
    await expect(page.getByText(/Sibling Discount \(10%\)/)).toBeVisible();

    // Tutors directory -> Native speakers filter -> Tutor profile
    await page.goto("/en/tutors");
    await page.getByRole("link", { name: "Native Speakers Only" }).click();
    await expect(page).toHaveURL(/\/en\/tutors\?native=1$/);
    await page.locator('a[href="/en/tutors/laoshi-mei-lin"]').first().click();
    await expect(page).toHaveURL(/\/en\/tutors\/laoshi-mei-lin$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Laoshi Mei Lin");

    // Branches + LocalBusiness JSON-LD
    await page.goto("/id/cabang");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cabang CourseLab Jakarta");
    const branchLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(branchLd).toContain('"@type":"LocalBusiness"');

    // Testimonials + AggregateRating JSON-LD
    await page.goto("/en/testimonials");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Testimonials & Exam Results",
    );
    const reviewLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(reviewLd).toContain('"@type":"AggregateRating"');

    // Blog -> Article
    await page.goto("/en/blog");
    await page.locator('a[href="/en/blog/cara-lulus-jlpt-n4-dalam-6-bulan"]').first().click();
    await expect(page).toHaveURL(/\/en\/blog\/cara-lulus-jlpt-n4-dalam-6-bulan$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("How to Pass JLPT N4");

    // About, FAQ, Legal
    await page.goto("/en/about");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("About CourseLab");

    await page.goto("/id/faq");
    const faqLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(faqLd).toContain('"@type":"FAQPage"');

    await page.goto("/en/privacy-policy");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Privacy Policy");

    await page.goto("/id/syarat-ketentuan");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Syarat & Ketentuan");

    await page.goto("/en/refund-policy");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Refund");
    await expect(page.getByText(/24 hours/)).toBeVisible();
  });

  test("validates and submits the bilingual contact form", async ({ page }) => {
    await page.goto("/en/contact");

    // Submit invalid phone first
    await page.getByLabel("Full Name").fill("Test Parent");
    await page.getByLabel("Email Address").fill("parent@example.com");
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("12345");
    await page.getByLabel("Your Message").fill("Looking for Mandarin classes for my 10-year-old.");
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByTestId("contact-error")).toBeVisible();

    // Fix phone and submit successfully
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("081234567890");
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByTestId("contact-success")).toBeVisible();
    await expect(page.getByTestId("contact-success")).toContainText("Message Received!");
  });

  test("serves localized sitemap.xml and robots.txt", async ({ request }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/id/program/bahasa/mandarin");
    expect(sitemapXml).toContain("/en/programs/languages/mandarin");
    expect(sitemapXml).toContain("/en/tutors/laoshi-mei-lin");
    expect(sitemapXml).toContain("/en/blog/cara-lulus-jlpt-n4-dalam-6-bulan");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /portal");
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Disallow: /api/");
    expect(robotsTxt).toContain("sitemap.xml");
  });
});
