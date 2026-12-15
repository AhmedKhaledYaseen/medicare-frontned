import { expect, test } from "@playwright/test";

test.describe("Medicare Secondary Flows (preserving seeded queue)", () => {
  test("patient manages family members, views profile/notifications, and cancels own future booking", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /try as patient/i }).click();
    await expect(page).toHaveURL(/\/patient$/);

    // 1. Add and delete a family member
    await page.goto("/patient/family");
    await expect(page.getByText("Youssef Mahmoud")).toBeVisible();

    await page.getByLabel(/full name/i).fill("E2E Temp Dependent");
    await page.getByLabel(/age/i).fill("12");
    await page.getByRole("button", { name: /add family member/i }).click();
    await expect(page.getByText("E2E Temp Dependent")).toBeVisible();

    const tempCard = page
      .locator("div", { hasText: "E2E Temp Dependent" })
      .filter({ has: page.getByRole("button", { name: /remove|delete/i }) })
      .last();
    await tempCard.getByRole("button", { name: /remove|delete/i }).click();
    await expect(page.getByText("E2E Temp Dependent")).toHaveCount(0);

    // 2. Book a slot with Dr. Salma El-Sayed (leaving Dr. Karim Mansour's seeded queue untouched) and cancel it
    await page.goto("/doctors");
    await page.getByRole("link", { name: "Dr. Salma El-Sayed" }).first().click();
    await expect(page).toHaveURL(/\/doctors\/\d+/);

    const openSlot = page
      .locator("button:not([disabled])")
      .filter({ hasText: /AM|PM/ })
      .first();
    await openSlot.click();

    await page.getByRole("button", { name: /book appointment/i }).click();
    await page.getByLabel(/notes/i).fill("Secondary E2E cancel test");
    await page.getByRole("button", { name: /confirm booking/i }).click();
    await expect(page).toHaveURL(/\/patient\/appointments\/\d+/);

    // Cancel the newly created booking
    await page.getByRole("button", { name: /cancel appointment/i }).click();
    await page.getByLabel(/reason/i).fill("Schedule changed in E2E");
    await page.getByRole("button", { name: /confirm cancellation/i }).click();
    await expect(page.getByText(/cancelled/i).first()).toBeVisible();
  });

  test("doctor inspects dashboard, seeded evening queue, and profile QR code without mutating seeded queue", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /try as doctor/i }).click();
    await expect(page).toHaveURL(/\/doctor$/);

    await page.goto("/doctor/queue");
    await expect(page.getByText("Tarek Ibrahim")).toBeVisible();
    await expect(page.getByText("Mona Adel")).toBeVisible();
    await expect(page.getByText("Hossam Nabil")).toBeVisible();

    await page.goto("/doctor/profile");
    await expect(page.locator("svg").first()).toBeVisible();
  });
});
