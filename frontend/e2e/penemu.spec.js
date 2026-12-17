import { itemPhoto } from "./photo-fixture.js";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";

const web = process.env.FOUNDLY_E2E_WEB_URL || "http://localhost:5173";
const number = "081299990088";
const instagram = "pemilik_browser_uji";
const proof = "Jahitan merah di dalam kompartemen dan stiker segitiga kecil";

async function request(
  page,
  path,
  body,
  method = body === undefined ? "GET" : "POST",
) {
  return page.evaluate(
    async ({ path, body, method }) => {
      const headers = {};
      if (method !== "GET") {
        const csrf = await (await fetch("/api/auth/csrf")).json();
        headers[csrf.headerName] = csrf.token;
        headers["Content-Type"] = "application/json";
      }
      let payload = body === undefined ? undefined : JSON.stringify(body);
      if (path === "/api/klaim" && method === "POST") {
        delete headers["Content-Type"];
        const canvas = document.createElement("canvas");
        canvas.width = 80;
        canvas.height = 60;
        const photo = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        );
        payload = new FormData();
        payload.append(
          "klaim",
          new Blob([JSON.stringify(body)], { type: "application/json" }),
        );
        payload.append("foto", photo, "bukti.png");
      }
      const response = await fetch(path, {
        method,
        credentials: "include",
        headers,
        ...(body === undefined ? {} : { body: payload }),
      });
      return { status: response.status, text: await response.text() };
    },
    { path, body, method },
  );
}

async function account(browser, name) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(web);
  const email = `penemu-${randomUUID()}@browser.uji.local`;
  const password = "PasswordUjiBrowser123";
  expect(
    (await request(page, "/api/auth/register", { nama: name, email, password }))
      .status,
  ).toBe(201);
  expect(
    (await request(page, "/api/auth/login", { email, password })).status,
  ).toBe(200);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeVisible();
  return { context, page };
}

async function report(page, jenis = "PENEMUAN") {
  const name = `Dompet browser ${randomUUID().slice(0, 8)}`;
  const response = await request(page, "/api/laporan", {
    jenis,
    kategori: "UMUM",
    namaBarang: name,
    deskripsiPublik: "Dompet hitam di ruang baca",
    ciriPrivat: "Kunci rahasia hanya penemu dan petugas",
    kampus: "Limo",
    area: "FIK",
    detailLokasi: "Meja ruang baca",
    waktuKejadian: "2026-11-01T10:00:00",
    nomorWhatsapp: number,
    instagram,
  });
  expect(response.status, response.text).toBe(201);
  return JSON.parse(response.text);
}

test("pelapor kehilangan bisa menerima foto penemu lalu menutup laporan", async ({
  browser,
}) => {
  const owner = await account(browser, "Pelapor Kehilangan");
  const finder = await account(browser, "Penemu Tanggapan");
  const name = `Kunci kehilangan ${randomUUID().slice(0, 8)}`;
  const details = "Gantungan berbentuk daun warna hijau";
  const responseDetails =
    "Kunci dengan gantungan daun ditemukan dekat pintu ruang baca";
  try {
    const lost = owner.page;
    const found = finder.page;
    await lost.goto(`${web}/#/laporan/baru?jenis=KEHILANGAN`);
    await lost.getByLabel("Nama barang", { exact: true }).fill(name);
    await lost.getByLabel("Kampus", { exact: true }).fill("Limo");
    await lost.getByLabel("Area / gedung", { exact: true }).fill("FIK");
    await lost.getByLabel("Detail lokasi", { exact: true }).fill("Ruang baca");
    await lost.getByLabel("Waktu kejadian (WIB)").fill("2026-11-01T10:00");
    await lost
      .getByLabel("Deskripsi barang (publik)", { exact: true })
      .fill(details);
    await expect(lost.getByLabel("Ciri privat", { exact: true })).toHaveCount(
      0,
    );
    await lost.getByLabel("Nomor WhatsApp").fill(number);
    await lost.getByLabel("Instagram").fill(instagram);
    await lost.getByRole("checkbox").check();
    const publish = lost.getByRole("button", { name: "Terbitkan laporan" });
    await lost.getByLabel("Foto barang (opsional)").setInputFiles(itemPhoto);
    await publish.click();
    await expect(lost).toHaveURL(/#\/laporan\/\d+$/);
    const path = new URL(lost.url()).hash;
    const search = `?kataKunci=${encodeURIComponent(name)}`;
    await found.goto(`${web}/#/temuan${search}`);
    await expect(
      found.getByRole("heading", { name: "Barang temuan di kampus" }),
    ).toBeVisible();
    await expect(
      found.getByText("Belum ada laporan", { exact: false }).first(),
    ).toBeVisible();
    await found.goto(`${web}/#/kehilangan${search}`);
    await expect(
      found.getByRole("heading", { name: "Barang hilang di kampus" }),
    ).toBeVisible();
    await found.setViewportSize({ width: 390, height: 900 });
    expect(
      await found.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
    await found
      .locator(".report-card-with-action")
      .filter({ hasText: name })
      .getByRole("link", { name: "Saya menemukan barang ini" })
      .click();
    await expect(found).toHaveURL(/#\/laporan\/\d+\?tanggapi=1$/);
    await expect(found.getByText(details, { exact: true })).toBeVisible();
    await expect(found.getByText(number, { exact: true })).toHaveCount(0);
    await expect(
      found
        .locator(".detail-card")
        .getByRole("form", { name: "Kirim tanggapan barang" }),
    ).toBeVisible();
    await found
      .getByLabel("Deskripsi barang yang kamu temukan")
      .fill(responseDetails);
    for (const width of [320, 390, 768, 1440]) {
      await found.setViewportSize({ width, height: 900 });
      expect(
        await found.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
    await found.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await found.getByRole("button", { name: "Kirim ke pelapor" }).click();
    await expect(
      found.getByRole("heading", { name: "Tanggapan saya" }),
    ).toBeVisible();
    const contact = found.getByRole("link", {
      name: "Hubungi pelapor lewat WhatsApp",
    });
    await expect(
      found.getByText(responseDetails, { exact: true }),
    ).toBeVisible();
    await expect(contact).toHaveCount(0);

    await lost
      .getByRole("link", { name: "Kelola tanggapan", exact: true })
      .click();
    await expect(
      lost.getByText(responseDetails, { exact: true }),
    ).toBeVisible();
    const evidence = lost.getByAltText(`Foto ${name}`, { exact: true }).last();
    await expect
      .poll(() => evidence.evaluate((img) => img.naturalWidth))
      .toBe(80);
    await lost.getByRole("button", { name: /Terima tanggapan/ }).click();
    await lost.getByRole("button", { name: "Konfirmasi terima" }).click();
    await expect(lost.getByText("Disetujui", { exact: true })).toBeVisible();
    await found.setViewportSize({ width: 390, height: 900 });
    await found.goto(`${web}/#/`);
    const popup = found.getByRole("dialog", { name: "Tanggapanmu diterima" });
    await expect(popup.getByText(name, { exact: true })).toBeVisible();
    await expect(popup.getByRole("button", { name: "Tutup" })).toBeFocused();
    await expect(
      lost.getByRole("dialog", { name: "Tanggapanmu diterima" }),
    ).toHaveCount(0);
    await popup.getByRole("button", { name: "Lihat tanggapan" }).click();
    await expect(found).toHaveURL(/#\/tanggapan-saya$/);
    await expect(popup).toHaveCount(0);
    await expect(contact).toHaveAttribute(
      "href",
      `https://wa.me/62${number.slice(1)}`,
    );
    await expect(
      found.getByRole("link", { name: /Instagram pelapor/ }),
    ).toBeVisible();

    const readReceipt = await found.request.get(
      `${web}/api/tanggapan-kehilangan/notifikasi`,
    );
    expect((await readReceipt.json()).baru).toEqual([]);
    await lost.getByRole("button", { name: "Barang sudah ditemukan" }).click();
    await expect(lost.getByText("Selesai", { exact: true })).toBeVisible();
    await found.goto(`${web}/#/kehilangan${search}`);
    await expect(
      found.getByText("Belum ada laporan", { exact: false }).first(),
    ).toBeVisible();
    const homeReports = found.waitForResponse((response) =>
      response.url().includes("/api/laporan?size=3"),
    );
    await found.goto(`${web}/#/`);
    await homeReports;
    await expect(found.getByRole("link", { name: `Buka ${name}` })).toHaveCount(
      0,
    );
    const publicDetail = await found.request.get(`${web}/api${path.slice(1)}`);
    expect(publicDetail.status()).toBe(404);
    await expect(
      lost.getByRole("link", { name: "Lihat laporan publik" }),
    ).toHaveCount(0);
  } finally {
    await Promise.all([owner.context.close(), finder.context.close()]);
  }
});

test("penemu menerima atau menolak ciri privat lalu mencatat pengembalian dari halaman sendiri", async ({
  browser,
}) => {
  const finder = await account(browser, "Penemu Browser");
  const owner = await account(browser, "Pemilik Browser");
  const competitor = await account(browser, "Pengaju Lain");
  const errors = [];
  finder.page.on("pageerror", (e) => errors.push(e.message));
  try {
    // Form temuan langsung membuka klaim, tanpa penerimaan Petugas.
    await finder.page.goto(`${web}/#/laporan/baru?jenis=PENEMUAN`);
    const name = `Dompet alur ${randomUUID().slice(0, 8)}`;
    await finder.page.getByLabel("Nama barang", { exact: true }).fill(name);
    await finder.page.getByLabel("Kampus", { exact: true }).fill("Limo");
    await finder.page.getByLabel("Area / gedung", { exact: true }).fill("FIK");
    await finder.page
      .getByLabel("Detail lokasi", { exact: true })
      .fill("Ruang baca");
    await finder.page
      .getByLabel("Waktu kejadian (WIB)", { exact: true })
      .fill("2026-11-01T10:00");
    await finder.page
      .getByLabel("Deskripsi publik", { exact: true })
      .fill("Dompet hitam di meja ruang baca");
    await finder.page
      .getByLabel("Ciri privat", { exact: true })
      .fill("Kunci rahasia hanya penemu dan petugas");
    await finder.page
      .getByLabel("Nomor WhatsApp", { exact: true })
      .fill("081277776666");
    await finder.page
      .getByLabel("Instagram (opsional)", { exact: true })
      .fill("penemu_uji");
    await finder.page.getByLabel("Foto barang (opsional)").setInputFiles({
      name: "dompet-uji.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAIAAAB+RarbAAAAYklEQVR4nO3PQQ0AIBDAMIRhge/5l4IMktFkAtZ1Zn/Ven4ADAwMDAwM/E3A9YDrAdcDrgdcD7gecD3gesD1gOsB1wOuB1wPuB5wPeB6wPWA6wHXA64HXA+4HnA94HrAE+8CJZhWMdC8SRkAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await finder.page
      .getByLabel("Saya akan memeriksa bukti sebelum mengembalikan barang")
      .check();
    await finder.page
      .getByLabel("Saya memastikan informasi laporan benar", { exact: false })
      .check();
    await finder.page
      .getByRole("button", { name: "Terbitkan laporan", exact: true })
      .click();
    await expect(finder.page).toHaveURL(/#\/laporan\/\d+$/);
    const id = Number(finder.page.url().match(/laporan\/(\d+)/)[1]);
    await owner.page.goto(`${web}/#/laporan/${id}`);
    await expect(
      owner.page.getByAltText(`Foto ${name}`, { exact: true }),
    ).toHaveCount(0);
    await owner.page
      .getByRole("link", { name: "Ini barang saya", exact: true })
      .click();
    const claimForm = owner.page.getByRole("form", {
      name: "Form permintaan barang",
    });
    await claimForm.getByLabel("Bukti kepemilikan 1").fill(proof);
    await claimForm.getByRole("checkbox").check();
    await claimForm
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    expect(
      await claimForm
        .getByLabel("Nomor WhatsApp")
        .evaluate((input) => input.validity.valueMissing),
    ).toBe(true);
    await expect(owner.page).toHaveURL(/\/klaim$/);
    await claimForm.getByLabel("Nomor WhatsApp").fill(number);
    await claimForm.getByLabel("Instagram (opsional)").fill(instagram);
    await claimForm
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    await expect(claimForm.getByRole("alert")).toContainText(
      "Pilih foto bukti barang",
    );
    await claimForm.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await claimForm
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    await expect(owner.page).toHaveURL(/#\/klaim-saya$/);
    await expect(
      owner.page.getByRole("link", { name: "Hubungi penemu lewat WhatsApp" }),
    ).toHaveCount(0);
    const other = await request(competitor.page, "/api/klaim", {
      laporanTemuanId: id,
      bukti: ["Isi kompartemen berbeda dan tanda yang tidak sesuai"],
      nomorWhatsapp: "081299990099",
    });
    expect(other.status).toBe(201);
    const rejected = JSON.parse(other.text).id;
    await finder.page.goto(`${web}/#/laporan-saya`);
    const row = finder.page.getByRole("row").filter({ hasText: name });
    await row.getByRole("link", { name: "Lihat klaim masuk" }).click();
    await expect(finder.page.getByText(number, { exact: true })).toBeVisible();
    await expect(finder.page.getByText(proof, { exact: true })).toBeVisible();
    const evidencePhoto = finder.page.getByAltText(
      "Foto bukti Pemilik Browser",
      { exact: true },
    );
    await evidencePhoto.scrollIntoViewIfNeeded();
    await expect
      .poll(() => evidencePhoto.evaluate((img) => img.naturalWidth))
      .toBe(80);
    const rejectedCard = finder.page.getByRole("article", {
      name: `Klaim masuk #${rejected}`,
      exact: true,
    });
    await rejectedCard.getByRole("button", { name: "Tolak klaim" }).click();
    let dialog = finder.page.getByRole("dialog");
    await dialog
      .getByLabel("Alasan penolakan")
      .fill("Tanda tersembunyi tidak cocok");
    await dialog
      .getByRole("button", { name: "Konfirmasi tolak", exact: true })
      .click();
    await expect(
      rejectedCard.getByText("Ditolak", { exact: true }),
    ).toBeVisible();
    await competitor.page.goto(`${web}/#/klaim-saya`);
    const ownRejected = competitor.page.getByRole("article", {
      name: `Klaim #${rejected}`,
      exact: true,
    });
    await expect(
      competitor.page.getByRole("heading", { name: "Belum ada klaim aktif" }),
    ).toBeVisible();
    await expect(ownRejected).toHaveCount(0);
    await competitor.page
      .getByRole("main")
      .getByRole("link", { name: "Riwayat klaim" })
      .click();
    await competitor.page
      .getByRole("button", { name: "Ditolak", exact: true })
      .click();
    await expect(
      ownRejected.getByText("Tanda tersembunyi tidak cocok"),
    ).toBeVisible();
    const acceptedCard = finder.page
      .getByRole("article")
      .filter({ hasText: proof });
    await acceptedCard.getByRole("button", { name: "Terima klaim" }).click();
    await finder.page
      .getByRole("dialog")
      .getByRole("button", { name: "Konfirmasi terima", exact: true })
      .click();
    await expect(
      finder.page.getByRole("button", { name: "Hapus laporan", exact: true }),
    ).toBeDisabled();
    await owner.page.goto(`${web}/#/klaim-saya`);
    const popup = owner.page.getByRole("dialog", { name: "Klaimmu diterima" });
    // Pengaju tetap di halaman yang sama; pop-up datang dari polling 20 detik.
    await expect(popup.getByText(name, { exact: true })).toBeVisible({
      timeout: 30000,
    });
    for (const width of [320, 390, 768, 1440]) {
      await owner.page.setViewportSize({ width, height: 900 });
      expect(
        await owner.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (process.env.FOUNDLY_E2E_EVIDENCE_DIR) {
      await mkdir(process.env.FOUNDLY_E2E_EVIDENCE_DIR, { recursive: true });
      await owner.page.setViewportSize({ width: 390, height: 900 });
      await owner.page.screenshot({
        path: `${process.env.FOUNDLY_E2E_EVIDENCE_DIR}/klaim-diterima-popup-390.png`,
      });
    }
    await popup.getByRole("button", { name: "Lihat klaim" }).click();
    await expect(popup).toHaveCount(0);
    await expect(
      owner.page.getByRole("link", { name: "Hubungi penemu lewat WhatsApp" }),
    ).toHaveAttribute("href", "https://wa.me/6281277776666");
    const foundPhoto = owner.page.getByAltText(`Foto ${name}`, { exact: true });
    await foundPhoto.scrollIntoViewIfNeeded();
    await expect
      .poll(() => foundPhoto.evaluate((img) => img.naturalWidth))
      .toBe(80);
    for (const width of [320, 390, 768, 1440]) {
      await owner.page.setViewportSize({ width, height: 900 });
      expect(
        await owner.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (process.env.FOUNDLY_E2E_EVIDENCE_DIR) {
      await owner.page.setViewportSize({ width: 390, height: 900 });
      await owner.page.screenshot({
        path: `${process.env.FOUNDLY_E2E_EVIDENCE_DIR}/klaim-diterima-kontak-390.png`,
        fullPage: true,
      });
    }
    await owner.page.reload();
    await expect(popup).toHaveCount(0);
    await expect(
      owner.page.getByRole("link", { name: "Hubungi penemu lewat WhatsApp" }),
    ).toBeVisible();
    await acceptedCard
      .getByRole("button", { name: "Barang sudah diserahkan", exact: true })
      .click();
    dialog = finder.page.getByRole("dialog");
    await dialog.getByRole("checkbox").check();
    await dialog
      .getByRole("button", { name: "Tandai laporan selesai", exact: true })
      .click();
    await expect(
      finder.page.getByText("Barang sudah dikembalikan — laporan selesai"),
    ).toBeVisible();
    await expect(
      finder.page.getByRole("link", { name: "Lihat laporan publik" }),
    ).toHaveCount(0);
    expect((await request(owner.page, `/api/laporan/${id}`)).status).toBe(404);
    const returnedPhoto = finder.page.getByAltText(`Foto ${name}`);
    await expect
      .poll(() => returnedPhoto.evaluate((img) => img.naturalWidth))
      .toBe(80);
    await finder.page.reload();
    await expect(
      finder.page.getByText("Barang sudah dikembalikan — laporan selesai"),
    ).toBeVisible();
    await finder.page
      .getByRole("button", { name: "Hapus laporan", exact: true })
      .click();
    await finder.page
      .getByRole("dialog")
      .getByRole("button", { name: "Ya, hapus laporan", exact: true })
      .click();
    await expect(finder.page).toHaveURL(/#\/laporan-saya$/);
    expect((await request(owner.page, `/api/laporan/${id}`)).status).toBe(404);
    expect(errors).toEqual([]);
  } finally {
    await finder.context.close();
    await owner.context.close();
    await competitor.context.close();
  }
});

test("kontak hanya terlihat oleh penemu terkait, tombol kelola ditolak untuk akun lain dan mobile tidak meluber", async ({
  browser,
}) => {
  const finder = await account(browser, "Penemu Privat");
  const owner = await account(browser, "Pemilik Privat");
  try {
    const found = await report(finder.page);
    const made = await request(owner.page, "/api/klaim", {
      laporanTemuanId: found.id,
      bukti: [proof],
      nomorWhatsapp: number,
      instagram,
    });
    expect(made.status).toBe(201);
    await owner.page.goto(`${web}/#/laporan/${found.id}`);
    await expect(owner.page.getByText(number, { exact: true })).toHaveCount(0);
    await expect(
      owner.page.getByRole("link", { name: "Lihat klaim masuk" }),
    ).toHaveCount(0);
    await owner.page.goto(`${web}/#/laporan/${found.id}/kelola`);
    await expect(owner.page.getByRole("alert")).toContainText(
      "Hanya pemilik laporan",
    );
    await expect(owner.page.getByText(number, { exact: true })).toHaveCount(0);
    await finder.page.goto(`${web}/#/laporan/${found.id}/kelola`);
    await expect(finder.page.getByText(number, { exact: true })).toBeVisible();
    for (const width of [320, 390, 768, 1440]) {
      await finder.page.setViewportSize({ width, height: 1000 });
      const evidenceDir = process.env.FOUNDLY_E2E_EVIDENCE_DIR;
      if (evidenceDir && [320, 1440].includes(width)) {
        await mkdir(evidenceDir, { recursive: true });
        await finder.page.screenshot({
          path: `${evidenceDir}/penemu-${width}.png`,
          fullPage: true,
        });
      }
      expect(
        await finder.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await finder.page.getByRole("button", { name: "Terima klaim" }).click();
      await expect(finder.page.getByRole("dialog")).toBeVisible();
      expect(
        await finder.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await finder.page.keyboard.press("Escape");
      await expect(finder.page.getByRole("dialog")).toHaveCount(0);
      await expect(
        finder.page.getByRole("button", { name: "Terima klaim" }),
      ).toBeFocused();
    }
    expect(
      (await request(owner.page, `/api/penemu/laporan/${found.id}/klaim`))
        .status,
    ).toBe(403);
  } finally {
    await finder.context.close();
    await owner.context.close();
  }
});

test("laporan kehilangan mewajibkan WhatsApp, Instagram opsional, dan dapat ditandai ditemukan", async ({
  browser,
}) => {
  const owner = await account(browser, "Pelapor Kehilangan");
  try {
    await owner.page.goto(`${web}/#/laporan/baru?jenis=KEHILANGAN`);
    await expect(owner.page.getByLabel("Nomor WhatsApp")).toHaveAttribute(
      "required",
      "",
    );
    await expect(
      owner.page.getByLabel("Instagram (opsional)"),
    ).not.toHaveAttribute("required", "");
    const lost = await report(owner.page, "KEHILANGAN");
    await owner.page.goto(`${web}/#/laporan/${lost.id}/kelola`);
    await owner.page
      .getByRole("button", { name: "Barang sudah ditemukan", exact: true })
      .click();
    await expect(
      owner.page.getByText("Selesai", { exact: true }),
    ).toBeVisible();
    const publicReport = await request(owner.page, `/api/laporan/${lost.id}`);
    expect(publicReport.status).toBe(404);
    expect(publicReport.text).not.toContain(number);
    expect(publicReport.text).not.toContain(instagram);
  } finally {
    await owner.context.close();
  }
});
