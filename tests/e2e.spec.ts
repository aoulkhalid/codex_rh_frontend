/**
 * End-to-end tests (need: backend + frontend running and `scripts/seed_demo` executed).
 *   E2E_PASSWORD='<DEMO_PASSWORD>' npx playwright test
 */
import { expect, test, type Page } from "@playwright/test";

const PASSWORD = process.env.E2E_PASSWORD || "Demo-Club-2026!";
const D = "@demo.clubrh.org";
async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByPlaceholder("nom@exemple.com").fill(email);
  await page.getByPlaceholder("Votre mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: /Se connecter/ }).click();
}

test("redirects anonymous visitors to the login page", async ({ page }) => {
  await page.goto("/members");
  await expect(page).toHaveURL(/\/login/);
});

test("wrong password shows a generic error", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("nom@exemple.com").fill("president" + D);
  await page.getByPlaceholder("Votre mot de passe").fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: /Se connecter/ }).click();
  await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
});

test("president sees every module, including Bureau and Historique", async ({ page }) => {
  await login(page, "president" + D);
  await expect(page.getByRole("heading", { name: /Bonjour/ })).toBeVisible();
  for (const label of ["Gestion des membres", "Gestion du Bureau", "Rapports", "Historique"]) await expect(page.getByRole("link", { name: label })).toBeVisible();
  await page.getByRole("link", { name: "Historique" }).click();
  await expect(page.getByText("Chaîne d'intégrité valide")).toBeVisible();
});

test("RH manager manages members but has no Bureau page", async ({ page }) => {
  await login(page, "karim.benslimane" + D);
  await expect(page.getByRole("link", { name: "Gestion du Bureau" })).toHaveCount(0);
  await page.getByRole("link", { name: "Gestion des membres" }).click();
  await expect(page.getByRole("button", { name: /Ajouter un membre/ })).toBeVisible();
  await page.getByPlaceholder("Rechercher par nom ou e-mail...").fill("amine");
  await expect(page.locator("tbody tr").first()).toContainText(/amine/i);
  await page.goto("/bureau");
  await expect(page.getByText("Seul le Président peut gérer le Bureau.")).toBeVisible();
});

test("RH manager evaluates a member; comment is mandatory", async ({ page }) => {
  await login(page, "karim.benslimane" + D);
  await page.getByRole("link", { name: "Gestion des membres" }).click();
  await page.locator("tbody tr a").first().click();
  await page.getByRole("button", { name: /Évaluer/ }).click();
  await expect(page.getByRole("button", { name: "Enregistrer l'évaluation" })).toBeDisabled();
  await page.getByPlaceholder(/Justifiez la note/).fill("Très bonne participation à l'atelier.");
  await page.getByRole("button", { name: "Enregistrer l'évaluation" }).click();
  await expect(page.getByText("Évaluation enregistrée.")).toBeVisible();
});

test("ordinary member only sees personal pages", async ({ page }) => {
  await login(page, "nabil.tazi" + D);
  for (const label of ["Gestion des membres", "Rapports", "Historique", "Gestion du Bureau"]) await expect(page.getByRole("link", { name: label })).toHaveCount(0);
  await page.getByRole("link", { name: "Mes évaluations" }).click();
  await expect(page.getByText("Ma note")).toBeVisible();
  await page.goto("/audit");
  await expect(page.getByText(/réservé au Président/)).toBeVisible();
});

test("dark mode toggle persists", async ({ page }) => {
  await login(page, "president" + D);
  await page.getByRole("button", { name: "Changer le thème" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
