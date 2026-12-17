import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { itemPhoto } from "./photo-fixture.js";
const web = process.env.FOUNDLY_E2E_WEB_URL || "http://localhost:5173";

async function login(page) {
  await page.goto(web);
  await page.evaluate(async (email) => {
    async function post(path, body) {
      const token = await (await fetch("/api/auth/csrf")).json();
      const response = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [token.headerName]: token.token,
        },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    }
    const password = "PasswordFotoBrowser123";
    await post("/api/auth/register", {
      nama: "Penemu Uji Foto",
      email,
      password,
    });
    await post("/api/auth/login", { email, password });
  }, `foto-${randomUUID()}@browser.uji.local`);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeVisible();
}
test("foto wajib temuan tampil publik dan dapat diganti oleh pemilik", async ({
  page,
}) => {
  await login(page);
  await page.goto(`${web}/#/laporan/baru`);
  const name = `Tas uji foto ${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Nama barang", { exact: true }).fill(name);
  await page.getByLabel("Kampus", { exact: true }).fill("Limo");
  await page.getByLabel("Area / gedung", { exact: true }).fill("FIK");
  await page.getByLabel("Detail lokasi", { exact: true }).fill("Ruang baca");
  await page.getByLabel("Waktu kejadian (WIB)").fill("2026-11-01T10:00");
  await page
    .getByLabel("Deskripsi publik", { exact: true })
    .fill("Tas uji biru di ruang baca");
  await page
    .getByLabel("Ciri privat", { exact: true })
    .fill("Tanda tersembunyi untuk pengujian foto");
  await page.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
  await expect(page.getByAltText("Pratinjau foto barang")).toBeVisible();
  await page.getByRole("checkbox").nth(0).check();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("button", { name: "Terbitkan laporan" }).click();
  await expect(page).toHaveURL(/#\/laporan\/\d+$/);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  const photo = page.getByAltText(`Foto ${name}`, { exact: true });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img) => img.naturalWidth)).toBe(80);
  const initial = await photo.getAttribute("src");
  await page.reload();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveAttribute("src", initial);
  await page.getByRole("link", { name: "Kelola laporan", exact: true }).click();
  await page.getByLabel("Foto barang (opsional)").setInputFiles(itemPhoto);
  await page.getByRole("button", { name: "Simpan foto", exact: true }).click();
  await expect(
    page.getByText("Foto barang disimpan.", { exact: true }),
  ).toBeVisible();
  await expect(photo).not.toHaveAttribute("src", initial);
  const replaced = await photo.getAttribute("src");
  expect((await page.request.get(replaced)).status()).toBe(200);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
  }
  await page.screenshot({
    path: "../.local/audit-photo-management.png",
    fullPage: true,
  });
  await expect(
    page.getByRole("button", { name: "Hapus foto", exact: true }),
  ).toHaveCount(0);
});

test("pilihan foto menolak format dan ukuran keliru serta dibersihkan saat beralih ke kehilangan", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await login(page);
  await page.goto(`${web}/#/laporan/baru`);
  const input = page.getByLabel("Foto barang (wajib)");
  await input.setInputFiles({
    name: "berkas.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await expect(
    page.getByText("Pilih foto JPEG atau PNG.", { exact: true }),
  ).toBeVisible();
  await input.setInputFiles({
    name: "besar.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(2097153),
  });
  await expect(
    page.getByText("Foto maksimal 2 MiB.", { exact: true }),
  ).toBeVisible();
  await input.setInputFiles(itemPhoto);
  await expect(page.getByAltText("Pratinjau foto barang")).toBeVisible();
  await page.getByRole("button", { name: "Batalkan pilihan foto" }).click();
  await expect(page.getByAltText("Pratinjau foto barang")).toHaveCount(0);
  await input.setInputFiles(itemPhoto);
  await page.getByRole("radio", { name: /Saya Kehilangan Barang/ }).check();
  await expect(page.getByLabel("Foto barang (opsional)")).toBeVisible();
  await expect(page.getByAltText("Pratinjau foto barang")).toHaveCount(0);
  await page.getByRole("radio", { name: /Saya Menemukan Barang/ }).check();
  await expect(page.getByAltText("Pratinjau foto barang")).toHaveCount(0);
  await expect(input).toBeVisible();
  expect(errors).toEqual([]);
});
