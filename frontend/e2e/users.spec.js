import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";

const web = process.env.FOUNDLY_E2E_WEB_URL || "http://localhost:5173";
const prefix = `Directory-${randomUUID()}`;
const password = "DirectoryTest123!";
const emails = Array.from(
  { length: 12 },
  (_, index) => `${prefix}-${index}@uji.local`,
);

test.beforeAll(async ({ playwright }) => {
  expect(["localhost", "127.0.0.1"]).toContain(new URL(web).hostname);
  const context = await playwright.request.newContext({ baseURL: web });
  try {
    const csrf = await (await context.get("/api/auth/csrf")).json();
    for (let index = 0; index < emails.length; index++) {
      const result = await context.post("/api/auth/register", {
        headers: { [csrf.headerName]: csrf.token },
        data: {
          nama: `${prefix} Pengguna ${index}`,
          email: emails[index],
          password,
        },
      });
      expect(result.status()).toBe(201);
    }
  } finally {
    await context.dispose();
  }
});

async function login(page, email, secret) {
  await page.goto("/#/masuk");
  const form = page.getByRole("form", { name: "Form masuk" });
  await form.getByLabel("Email atau username", { exact: true }).fill(email);
  await form.getByLabel("Password", { exact: true }).fill(secret);
  await form
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeVisible();
}

test("Petugas melihat akun nyata, mencari, memfilter, dan mengganti halaman pada desktop/mobile", async ({
  page,
}) => {
  await login(
    page,
    process.env.FOUNDLY_E2E_PETUGAS_EMAIL,
    process.env.FOUNDLY_E2E_PETUGAS_PASSWORD,
  );
  await page.goto("/#/petugas");
  await page.getByRole("button", { name: "Pengguna", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Pengguna terdaftar", exact: true }),
  ).toBeVisible();
  const search = page.getByRole("search", { name: "Cari pengguna" });
  await search
    .getByLabel("Cari nama atau email", { exact: true })
    .fill(prefix.toUpperCase());
  await search
    .getByRole("button", { name: "Cari pengguna", exact: true })
    .click();
  await expect(
    page.getByText("12 pengguna dalam hasil pencarian", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".users-table tbody tr")).toHaveCount(10);
  await expect(page.locator(".users-table")).toContainText("Belum terhubung");
  await page.getByRole("button", { name: "Berikutnya", exact: true }).click();
  await expect(page.locator(".users-table tbody tr")).toHaveCount(2);
  await expect(
    page.getByText("Halaman 2 dari 2", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Terhubung Google", { exact: true })
    .selectOption("terhubung");
  await expect(
    page.getByRole("heading", {
      name: "Belum ada pengguna yang cocok",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByLabel("Terhubung Google", { exact: true })
    .selectOption("semua");
  await page
    .getByLabel("Status akun", { exact: true })
    .selectOption("nonaktif");
  await expect(
    page.getByRole("heading", {
      name: "Belum ada pengguna yang cocok",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reset pencarian", exact: true })
    .click();
  await expect(
    search.getByLabel("Cari nama atau email", { exact: true }),
  ).toHaveValue("");
  await search
    .getByLabel("Cari nama atau email", { exact: true })
    .fill(emails[0]);
  await search
    .getByRole("button", { name: "Cari pengguna", exact: true })
    .click();
  await expect(page.locator(".users-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".users-table")).toContainText(
    emails[0].toLowerCase(),
  );
  const output =
    process.env.FOUNDLY_E2E_USERS_EVIDENCE_DIR || "../.local/users-evidence";
  await mkdir(output, { recursive: true });
  await page.screenshot({ path: `${output}/desktop.png`, fullPage: true });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("heading", { name: "Pengguna terdaftar", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${output}/mobile.png`, fullPage: true });
  await page
    .getByRole("button", { name: "Pemeriksaan klaim", exact: true })
    .click();
  await expect(page.getByLabel("Filter status", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pengguna terdaftar", exact: true }),
  ).toHaveCount(0);
});

test("Guest dan pengguna biasa tidak dapat membaca daftar pengguna", async ({
  page,
}) => {
  await page.goto("/#/petugas");
  await expect(
    page.getByRole("heading", { name: "Masuk untuk melanjutkan", exact: true }),
  ).toBeVisible();
  expect((await page.request.get("/api/petugas/pengguna")).status()).toBe(401);
  await login(page, emails[0], password);
  await page.goto("/#/petugas");
  await expect(
    page.getByRole("heading", { name: "Area khusus petugas", exact: true }),
  ).toBeVisible();
  expect((await page.request.get("/api/petugas/pengguna")).status()).toBe(403);
  await expect(
    page.getByRole("button", { name: "Pengguna", exact: true }),
  ).toHaveCount(0);
});
