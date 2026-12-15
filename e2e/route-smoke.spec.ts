import { expect, test } from "@playwright/test";

test.describe("Medicare Route Smoke & Guards", () => {
  test("public routes render and invalid dynamic IDs return 404", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/doctors");
    await expect(page.getByText("Dr. Karim Mansour").first()).toBeVisible();

    const invalidRes = await page.goto("/doctors/1abc");
    expect(invalidRes?.status()).toBe(404);

    await page.goto("/login");
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();

    await page.goto("/register");
    await expect(
      page.getByRole("button", { name: /create account/i })
    ).toBeVisible();
  });

  test("patient routes render and role guard redirects away from /doctor", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /try as patient/i }).click();
    await expect(page).toHaveURL(/\/patient$/);

    for (const route of [
      "/patient/appointments",
      "/patient/records",
      "/patient/family",
      "/patient/favorites",
      "/patient/notifications",
      "/patient/profile",
    ]) {
      const res = await page.goto(route);
      expect(res?.status()).toBeLessThan(400);
      await expect(page.locator("main")).toBeVisible();
    }

    await page.goto("/doctor");
    await expect(page).toHaveURL(/\/patient$/);
  });

  test("doctor routes render and role guard redirects away from /patient", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /try as doctor/i }).click();
    await expect(page).toHaveURL(/\/doctor$/);

    for (const route of [
      "/doctor/queue",
      "/doctor/appointments",
      "/doctor/notifications",
      "/doctor/profile",
    ]) {
      const res = await page.goto(route);
      expect(res?.status()).toBeLessThan(400);
      await expect(page.locator("main")).toBeVisible();
    }

    await page.goto("/patient");
    await expect(page).toHaveURL(/\/doctor$/);
  });
});
