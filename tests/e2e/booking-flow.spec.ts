import { expect, test } from "@playwright/test";

test.describe("Phase 4 placement test, 6-step trial wizard, .ics download, and admin pipeline", () => {
  test("takes Korean placement test -> pre-fills Trial Wizard -> preserves state on reload -> books trial -> downloads .ics -> updates Admin Pipeline", async ({
    page,
    request,
  }) => {
    // 1. Complete Placement Test for Korean in English
    await page.goto("/en/placement-test?bahasa=korean");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Free Language Placement Test",
    );

    // Select correct answers for all 5 Korean questions
    await page.getByTestId("quiz-ko-1-opt-1").click();
    await page.getByTestId("quiz-ko-2-opt-1").click();
    await page.getByTestId("quiz-ko-3-opt-1").click();
    await page.getByTestId("quiz-ko-4-opt-1").click();
    await page.getByTestId("quiz-ko-5-opt-1").click();

    await page.getByLabel("Full Name").fill("Nadia Placement");
    await page.getByLabel("Email Address").fill("nadia.plc@example.com");
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("081234567890");
    await page.getByRole("checkbox").check();
    await page.getByTestId("placement-submit").click();

    await expect(page.getByTestId("placement-result")).toBeVisible();
    await expect(page.getByTestId("suggested-level")).toContainText("TOPIK II");

    // 2. Click CTA to jump into Trial Wizard with program & level pre-selected at Step 2
    await page.getByTestId("placement-book-trial-cta").click();
    await expect(page).toHaveURL(/\/en\/trial\?.*program=korean/);
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 2 of 6");

    // Verify URL state survives page reload!
    await page.reload();
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 2 of 6");

    // Step 2: Private + Online -> Step 3
    await page.getByTestId("format-option-private").click();
    await page.getByTestId("delivery-option-online").click();
    await page.getByTestId("wizard-next").click();

    // Step 3: Pick a private WIB slot -> Step 4
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 3 of 6");
    await page.getByTestId("slot-option-2").click();
    await page.getByTestId("wizard-next").click();

    // Step 4: Student Details -> Step 5
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 4 of 6");
    await page.getByLabel("Student Name").fill("Nadia Korean Learner");
    await page.getByLabel("Student Age (Years)").fill("21");
    await page.getByTestId("wizard-next").click();

    // Step 5: Contact -> Step 6
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 5 of 6");
    await page.getByLabel("Contact / Parent Name").fill("Nadia Placement");
    await page.getByLabel("Email for Confirmation & Calendar Invite").fill("nadia.plc@example.com");
    await page.getByLabel("WhatsApp Number (+62 / 08...)").fill("081234567890");
    await page.getByRole("checkbox").check();
    await page.getByTestId("wizard-next").click();

    // Step 6: Confirm & Submit
    await expect(page.getByTestId("wizard-step-badge")).toContainText("Step 6 of 6");
    await page.getByTestId("wizard-submit").click();

    await expect(page.getByTestId("trial-success")).toBeVisible();
    const bookingRef = (await page.getByTestId("booking-ref").textContent())?.trim() ?? "";
    expect(bookingRef).toMatch(/^trl-/);

    // Verify WhatsApp confirmation link & downloadable .ics calendar endpoint
    await expect(page.getByTestId("trial-whatsapp-confirm")).toHaveAttribute(
      "href",
      new RegExp(bookingRef),
    );
    const icsHref = await page.getByTestId("trial-ics-download").getAttribute("href");
    expect(icsHref).toBe(`/api/trials/${bookingRef}/ics`);

    const icsRes = await request.get(icsHref ?? "");
    expect(icsRes.status()).toBe(200);
    expect(icsRes.headers()["content-type"]).toContain("text/calendar");
    const icsText = await icsRes.text();
    expect(icsText).toContain("BEGIN:VCALENDAR");
    expect(icsText).toContain(`UID:${bookingRef}@courselab.id`);

    // 3. Log in as seeded Admin and update the trial status in /en/admin/trial pipeline
    await page.goto("/en/login");
    await page.getByLabel("Email Address").fill("admin@courselab.id");
    await page.getByLabel("Password").fill("CourseLabAdmin123!");
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL(/\/en\/admin$/);

    await page.getByRole("link", { name: "Trial Bookings Pipeline" }).click();
    await expect(page).toHaveURL(/\/en\/admin\/trial$/);
    await expect(page.getByTestId(`trial-card-${bookingRef}`)).toBeVisible();

    await page.getByTestId(`trial-status-select-${bookingRef}`).selectOption("CONFIRMED");
    await page.getByTestId(`trial-status-save-${bookingRef}`).click();
    await expect(page.getByTestId(`trial-status-badge-${bookingRef}`)).toContainText("Confirmed");
  });
});
