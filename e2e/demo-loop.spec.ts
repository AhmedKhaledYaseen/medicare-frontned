import { expect, test } from "@playwright/test";

test.describe("Medicare Patient + Doctor E2E Demo Loop", () => {
  test("demo patient books today, doctor calls next and completes consultation, patient views record", async ({
    page,
  }) => {
    // 1. Patient demo sign-in
    await page.goto("/");
    await page.getByRole("button", { name: /try as patient/i }).click();
    await expect(page).toHaveURL(/\/patient$/);

    // 2. Find main demo doctor and book an available daytime slot
    await page.goto("/doctors");
    await page.getByRole("link", { name: "Dr. Karim Mansour" }).first().click();
    await expect(page).toHaveURL(/\/doctors\/\d+/);

    const openSlot = page
      .locator("button:not([disabled])")
      .filter({ hasText: /AM|PM/ })
      .first();
    await openSlot.click();

    await page.getByRole("button", { name: /book appointment/i }).click();
    await page.getByLabel(/notes/i).fill("E2E checkup");
    await page.getByRole("button", { name: /confirm booking/i }).click();

    await expect(page).toHaveURL(/\/patient\/appointments\/\d+/);
    await expect(page.getByText(/live queue tracker/i)).toBeVisible();

    // 3. Sign out -> Doctor demo sign-in -> Call Next -> Complete Consultation
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("button", { name: /try as doctor/i }).click();
    await expect(page).toHaveURL(/\/doctor$/);

    await page.goto("/doctor/queue");
    await page.getByRole("button", { name: /call next patient/i }).click();

    const confirmCall = page.getByRole("button", {
      name: /confirm & call next/i,
    });
    if (await confirmCall.isVisible().catch(() => false)) {
      await confirmCall.click();
    }

    await expect(page.getByText(/currently in consultation/i)).toBeVisible();
    await page.getByRole("link", { name: /open consultation/i }).click();
    await expect(page).toHaveURL(/\/doctor\/consultation\/\d+/);

    await page.getByLabel(/diagnosis/i).fill("Acute seasonal bronchitis");
    await page.getByRole("button", { name: /add medication/i }).click();
    await page.getByLabel(/medication name/i).fill("Azithromycin");
    await page.getByLabel(/category/i).fill("Antibiotic");
    await page.getByLabel(/dosage/i).fill("500mg daily");
    await page.getByLabel(/duration/i).fill("5 days");
    await page.getByLabel(/instructions/i).fill("Hydrate and rest");
    await page.getByRole("button", { name: /complete consultation/i }).click();

    await expect(page).toHaveURL(/\/doctor\/queue$/);

    // 4. Sign out -> Patient checks Medical Records
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("button", { name: /try as patient/i }).click();
    await expect(page).toHaveURL(/\/patient$/);

    await page.goto("/patient/records");
    await expect(
      page.getByText("Acute seasonal bronchitis").first()
    ).toBeVisible();
    await page
      .getByRole("link", { name: /open record/i })
      .first()
      .click();
    await expect(page.getByText("Azithromycin")).toBeVisible();
  });
});
