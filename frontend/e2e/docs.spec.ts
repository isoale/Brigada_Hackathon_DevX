import { expect, test } from "@playwright/test";

// La guía pública es la documentación para usuarios: tiene que existir en los
// dos idiomas y estar enlazada desde la landing.

test("la guía pública renderiza en español y en inglés", async ({ page }) => {
  await page.goto("/docs");
  await expect(
    page.getByRole("heading", { level: 1, name: /Todo lo que necesitás para usar Caudal/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Cuánto cuesta" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/docs$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Everything you need to use Caudal/ }),
  ).toBeVisible();
});

test("la landing enlaza a la guía", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Guía de uso" }).first().click();
  await expect(page).toHaveURL(/\/docs$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Todo lo que necesitás para usar Caudal/ }),
  ).toBeVisible();
});
