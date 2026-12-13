import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  chromium,
  expect,
} from "../frontend/node_modules/@playwright/test/index.mjs";

const base =
  process.env.FOUNDLY_PREVIEW_URL || "http://127.0.0.1:5174/design-preview/";
const output = fileURLToPath(new URL("./bukti/", import.meta.url));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
const unexpectedRequests = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (
    !r.url().startsWith(new URL(base).origin) ||
    new URL(r.url()).pathname.startsWith("/api/")
  )
    unexpectedRequests.push(r.url());
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`);
});
let responsiveChecks = 0;
const interactionChecks = [];
const visit = async (path) => {
  await page.goto(`${base}#${path}`);
  const pathOnly = path.split("?")[0];
  const titles = {
    "/": "Beranda",
    "/barang": "Cari barang",
    "/masuk": "Masuk",
    "/daftar": "Daftar",
    "/lapor": "Buat laporan",
    "/panduan": "Cara kerja",
  };
  await expect(page).toHaveTitle(
    `${titles[pathOnly] || "Detail barang"} | Foundly — Preview`,
  );
  await page.locator("main h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
};
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/",
      "/barang",
      "/barang/1",
      "/masuk",
      "/daftar",
      "/lapor",
      "/panduan",
    ]) {
      await visit(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      assert.equal(
        overflow,
        false,
        `Horizontal overflow at ${width}px on ${path}`,
      );
      await expect(page.locator("main h1")).toHaveCount(1);
      await expect(page.locator("header .account-nav a")).toHaveCount(2);
      responsiveChecks++;
    }
  }
  await visit("/");
  await page.getByLabel("Barang apa yang kamu cari?").fill("earphone");
  await page.getByLabel("Lokasi kampus").selectOption("Limo");
  await page.locator("#search-form button").click();
  await page.waitForURL(/#\/barang\?/);
  await expect(page.locator(".report-card")).toHaveCount(1);
  assert.match(await page.locator(".report-card h3").textContent(), /Earphone/);
  interactionChecks.push("Search keyword and campus from home");
  await page.getByRole("button", { name: "Reset filter" }).click();
  await expect(page.locator(".report-card")).toHaveCount(6);
  await page
    .getByRole("combobox", { name: "Kategori barang" })
    .selectOption("KARTU_IDENTITAS");
  await expect(page.locator(".report-card")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Dicari pemilik", exact: true })
    .click();
  await expect(page.locator(".report-card")).toHaveCount(0);
  assert.equal(
    await page
      .getByRole("heading", { name: "Belum ada barang yang sesuai" })
      .count(),
    1,
  );
  interactionChecks.push(
    "Combined category and type filters, reset and empty state",
  );
  await visit("/");
  await page.getByRole("button", { name: "Ditemukan", exact: true }).click();
  await expect(page.locator("#home-reports .report-card")).toHaveCount(3);
  await expect(page.locator("#home-reports .badge.lost")).toHaveCount(0);
  await page.locator("#home-reports .report-card").first().click();
  await page.waitForURL(/#\/barang\/1$/);
  await page.getByRole("link", { name: /Masuk untuk klaim/ }).click();
  await page.waitForURL(/#\/masuk/);
  await page.locator("#auth-form").waitFor();
  await expect(page.getByRole("form")).toHaveCount(1);
  await page.getByRole("link", { name: "Daftar sekarang" }).click();
  await page.waitForURL(/#\/daftar/);
  assert.match(page.url(), /next=%2Fklaim/);
  await expect(page.getByRole("form")).toHaveCount(1);
  interactionChecks.push(
    "Home type tabs, report detail, claim entry and preserved next route",
  );
  await page
    .getByRole("button", { name: "Daftar dengan Google", exact: true })
    .click();
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog:modal")).toHaveCount(0);
  assert.equal(
    await page
      .getByRole("button", { name: "Daftar dengan Google", exact: true })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  interactionChecks.push(
    "Google preview explanation, Escape close and focus restoration",
  );
  await page.getByLabel("Nama lengkap").fill("Akun Contoh");
  await page.getByLabel("Email", { exact: true }).fill("contoh@example.test");
  await page.locator("#password").fill("contoh12345");
  await page.getByRole("button", { name: "Tampilkan password" }).click();
  assert.equal(await page.locator("#password").getAttribute("type"), "text");
  await page.getByRole("button", { name: "Sembunyikan password" }).click();
  assert.equal(
    await page.locator("#password").getAttribute("type"),
    "password",
  );
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  assert.equal(await page.locator("#password").inputValue(), "");
  await page.getByRole("button", { name: "Mengerti" }).click();
  interactionChecks.push(
    "Registration validation, password visibility and simulated submission with reset",
  );
  await visit("/masuk");
  await page.getByLabel("Email", { exact: true }).fill("contoh@example.test");
  await page.locator("#password").fill("contoh12345");
  await page
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  await page.keyboard.press("Escape");
  interactionChecks.push("Login simulated submission");
  await visit("/lapor?jenis=PENEMUAN");
  assert.equal(await page.locator("#report-kind").inputValue(), "PENEMUAN");
  await page.getByLabel("Nama barang", { exact: true }).fill("Barang contoh");
  await page.getByLabel("Kategori", { exact: true }).selectOption("UMUM");
  await page
    .getByLabel("Deskripsi untuk publik")
    .fill("Deskripsi umum contoh untuk review desain");
  await page.getByLabel("Kampus", { exact: true }).selectOption("Limo");
  await page.getByLabel("Area atau gedung").fill("Perpustakaan");
  await page.getByLabel("Tanggal kejadian").fill("2026-12-09");
  await page.getByLabel("Detail lokasi").fill("Meja baca");
  await page.getByRole("button", { name: /Coba tampilan laporan/ }).click();
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  await page.keyboard.press("Escape");
  interactionChecks.push(
    "Found report intent, report form and simulated submission",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await visit("/");
  await page.getByRole("button", { name: "Buka menu" }).click();
  await expect(page.locator(".menu-button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".menu-button")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.locator("nav").getByRole("link", { name: "Cari barang" }).click();
  await page.waitForURL(/#\/barang$/);
  await expect(page.locator(".menu-button")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  interactionChecks.push("Mobile menu, Escape and route close");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit("/");
  assert.equal(
    await page
      .locator(".button")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration),
    "0s",
  );
  interactionChecks.push("Reduced motion");
  assert.equal(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
    0,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpectedRequests, []);
  interactionChecks.push(
    "No page/HTTP errors, external/API requests or browser storage",
  );
  for (const [name, path, width, height] of [
    ["beranda-desktop", "/", 1440, 1000],
    ["masuk-desktop", "/masuk", 1440, 1000],
    ["daftar-desktop", "/daftar", 1440, 1000],
    ["beranda-mobile", "/", 390, 844],
    ["masuk-mobile", "/masuk", 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await visit(path);
    await page.screenshot({ path: `${output}${name}.png`, fullPage: true });
  }
  const result = {
    status: "passed",
    responsiveChecks,
    widths: [320, 390, 768, 1024, 1440],
    routes: 7,
    interactionChecks,
    screenshots: 5,
    errors,
    unexpectedRequests,
    limitations:
      "Static preview with fictional data; no production API, actual Google login, backend or live deployment validation",
  };
  await writeFile(
    `${output}verification.json`,
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
