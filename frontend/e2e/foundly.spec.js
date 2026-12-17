import { itemPhoto } from "./photo-fixture.js";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";

const password = "PasswordUji-Foundly123";
const web = process.env.FOUNDLY_E2E_WEB_URL || "http://localhost:5173";
// Default melalui proxy /api, sama seperti jalur browser pada deployment.
const api = process.env.FOUNDLY_E2E_API_URL || new URL(web).origin;
const uniqueEmail = () => `browser-${randomUUID()}@uji.foundly.local`;
const evidenceDir =
  process.env.FOUNDLY_E2E_EVIDENCE_DIR || "../docs/uas/bukti/figma";

// Database demo PostgreSQL baru belum memiliki laporan dari run historis MySQL.
test.beforeAll(async ({ playwright }) => {
  const seed = await playwright.request.newContext();
  try {
    const available = await seed.get(`${api}/api/laporan?size=1`);
    expect(available.ok()).toBe(true);
    const total = (await available.json()).totalElements;
    if (total >= 7) return;
    const email = uniqueEmail();
    async function post(path, body) {
      const token = await (await seed.get(`${api}/api/auth/csrf`)).json();
      const response = await seed.post(`${api}${path}`, {
        data: body,
        headers: { [token.headerName]: token.token },
      });
      expect(response.ok(), await response.text()).toBe(true);
    }
    await post("/api/auth/register", {
      nama: "Data Uji Awal",
      email,
      password,
    });
    await post("/api/auth/login", { email, password });
    for (let index = total; index < 7; index++) {
      await post("/api/laporan", {
        jenis: index % 2 === 0 ? "PENEMUAN" : "KEHILANGAN",
        kategori: "ELEKTRONIK",
        namaBarang: `Headphone kampus uji awal ${index + 1}`,
        deskripsiPublik: "Data fiktif untuk pengujian katalog dan paginasi.",
        ciriPrivat: "Ciri privat data uji awal.",
        kampus: "Pondok Labu",
        area: "Gedung FIK",
        detailLokasi: "Meja uji",
        waktuKejadian: "2026-11-01T09:00:00",
        nomorWhatsapp: "081200000001",
      });
    }
  } finally {
    await seed.dispose();
  }
});

async function call(
  page,
  path,
  body,
  method = body === undefined ? "GET" : "POST",
  base = api,
) {
  return page.evaluate(
    async ({ base, path, body, method }) => {
      const headers = {};
      if (!["GET", "HEAD"].includes(method)) {
        const csrf = await (
          await fetch(`${base}/api/auth/csrf`, { credentials: "include" })
        ).json();
        headers[csrf.headerName] = csrf.token;
        if (body !== undefined) headers["Content-Type"] = "application/json";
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
      const result = await fetch(`${base}${path}`, {
        method,
        credentials: "include",
        headers,
        ...(body === undefined ? {} : { body: payload }),
      });
      return {
        status: result.status,
        data: result.status === 204 ? null : await result.json(),
      };
    },
    { base, path, body, method },
  );
}
async function register(page, email, name = "Mahasiswa Uji Browser") {
  await page.goto(`${web}/#/daftar`);
  const form = page.getByRole("form", { name: "Form pendaftaran" });
  await form.getByLabel("Nama lengkap").fill(name);
  await form.getByLabel("Email", { exact: true }).fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/#\/masuk/);
}
async function login(page, email, secret = password, base = web) {
  await page.goto(`${base}/#/masuk`);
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
async function report(page, { kind, name, secret }) {
  await page.goto(`${web}/#/laporan/baru`);
  await page
    .getByRole("radio", {
      name:
        kind === "PENEMUAN"
          ? "Saya Menemukan Barang"
          : "Saya Kehilangan Barang",
    })
    .check();
  await page.getByRole("radio", { name: "Barang elektronik" }).check();
  await page.getByLabel("Nama barang", { exact: true }).fill(name);
  await page
    .getByLabel("Deskripsi publik", { exact: true })
    .fill("Headphone hitam dengan bantalan abu-abu.");
  await page.getByLabel("Ciri privat", { exact: false }).fill(secret);
  await page.getByLabel("Kampus", { exact: true }).fill("Pondok Labu");
  await page.getByLabel("Area / gedung", { exact: true }).fill("Gedung FIK");
  await page
    .getByLabel("Detail lokasi", { exact: true })
    .fill("Meja dekat pintu kelas");
  await page
    .getByLabel("Waktu kejadian (WIB)", { exact: true })
    .fill("2026-11-01T09:00");
  if (kind === "PENEMUAN")
    await page
      .getByLabel("Saya akan memeriksa bukti sebelum mengembalikan barang")
      .check();
  await page.getByLabel("Nomor WhatsApp").fill("081200000001");
  await page
    .getByLabel(
      "Saya memastikan informasi laporan benar dan deskripsi publik tidak membuka ciri rahasia.",
    )
    .check();
  await page
    .getByRole("button", { name: "Terbitkan laporan", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/laporan\/\d+$/);
  return Number(page.url().match(/#\/laporan\/(\d+)/)[1]);
}
async function screenshot(page, name) {
  await mkdir(evidenceDir, { recursive: true });
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${evidenceDir}/${name}.png`,
    fullPage: true,
  });
}

test("tautan navigasi, bagikan, halaman hilang, dan tujuan masuk petugas", async ({
  page,
  context,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${web}/#/`);
  const navigation = page.getByRole("navigation", { name: "Menu utama" });
  await expect(navigation).toBeVisible();
  const links = await navigation.getByRole("link").evaluateAll((elements) =>
    elements.map((element) => ({
      name: element.textContent,
      href: element.getAttribute("href"),
    })),
  );
  for (const link of links) {
    await navigation
      .getByRole("link", { name: link.name, exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(link.href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"),
    );
    await expect(
      page.locator("main").getByRole("heading").first(),
    ).toBeVisible();
  }
  await page
    .getByRole("link", { name: "Foundly, beranda", exact: true })
    .click();
  const reports = await call(page, "/api/laporan?size=1");
  expect(reports.data.data.length).toBeGreaterThan(0);
  const id = reports.data.data[0].id;
  await page.goto(`${web}/#/laporan/${id}`);
  await expect(page.locator(".report-detail h1")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Baca cara klaim barang" }),
  ).toHaveCount(0);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expect(
    page.getByText("Tautan laporan disalin", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    `${web}/#/laporan/${id}`,
  );
  await expect(
    page.getByRole("link", { name: "Cara kerja", exact: true }),
  ).toHaveCount(0);
  await page.goto(`${web}/#/laporan/999999999`);
  await expect(page.getByRole("alert")).toContainText(/tidak ditemukan/i);
  await page.goto(`${web}/#/halaman-tidak-ada`);
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Kembali ke beranda", exact: true })
    .click();
  await page.goto(`${web}/#/masuk?next=%2Fpetugas`);
  const form = page.getByRole("form", { name: "Form masuk" });
  await form
    .getByLabel("Email atau username", { exact: true })
    .fill(process.env.FOUNDLY_E2E_PETUGAS_EMAIL);
  await form
    .getByLabel("Password", { exact: true })
    .fill(process.env.FOUNDLY_E2E_PETUGAS_PASSWORD);
  await form
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/petugas$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pusat kendali layanan Foundly.",
  );
  expect(errors).toEqual([]);
});

test("akun: validasi form, registrasi, login gagal/berhasil, dan pembatasan petugas", async ({
  page,
}) => {
  const email = uniqueEmail();
  await page.goto("/#/daftar");
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page.locator("input:invalid").first()).toBeVisible();
  await register(page, email);
  await page
    .getByRole("form", { name: "Form masuk" })
    .getByLabel("Email atau username", { exact: true })
    .fill(email);
  await page
    .getByRole("form", { name: "Form masuk" })
    .getByLabel("Password", { exact: true })
    .fill("password-salah");
  await page
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Email atau password salah",
  );
  await screenshot(page, "01-login-validasi");
  await login(page, email);
  await page.goto("/#/petugas");
  await expect(
    page.getByRole("heading", { name: "Area khusus petugas" }),
  ).toBeVisible();
  expect((await call(page, "/api/petugas/klaim")).status).toBe(403);
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
  expect((await call(page, "/api/auth/me")).status).toBe(401);
});

test("beranda, aset lokal, filter katalog, navigasi keyboard dan ukuran layar", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${web}/#/`);
  await expect(
    page.getByRole("heading", {
      name: /Yang hilang,\s*kita cari kembali/,
    }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".home-grid .report-card").first()).toBeVisible();
  await screenshot(page, "07-beranda-desktop");
  await expect(page.locator(".landing-hero img")).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        document.fonts.check('16px "DM Sans"') &&
        document.fonts.check('36px "DM Sans"'),
    ),
  ).toBe(true);
  await page.getByLabel("Barang apa yang kamu cari?").fill("Headphone kampus");
  await page.getByLabel("Lokasi kampus").selectOption("Pondok Labu");
  await page.getByRole("button", { name: "Cari barang", exact: true }).click();
  await expect(page.getByLabel("Kata kunci", { exact: true })).toHaveValue(
    "Headphone kampus",
  );
  await expect(page.getByLabel("Kampus", { exact: true })).toHaveValue(
    "Pondok Labu",
  );
  await page.getByLabel("Kategori", { exact: true }).selectOption("ELEKTRONIK");
  await page.getByRole("button", { name: "Cari barang", exact: true }).click();
  await expect(page.locator(".report-card").first()).toBeVisible();
  await page
    .getByRole("button", { name: "Barang Temuan", exact: true })
    .click();
  await expect(page.locator(".report-card").first()).toBeVisible();
  expect(await page.locator(".report-kind").allTextContents()).toEqual(
    expect.arrayContaining(["Ditemukan"]),
  );
  expect(
    (await page.locator(".report-kind").allTextContents()).every(
      (type) => type === "Ditemukan",
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Reset filter" }).click();
  await expect(page.getByLabel("Kata kunci", { exact: true })).toBeEmpty();
  await expect(page.getByLabel("Kategori", { exact: true })).toHaveValue("");
  if (
    await page.getByRole("button", { name: "Berikutnya", exact: true }).count()
  ) {
    await page.getByRole("button", { name: "Berikutnya", exact: true }).click();
    await expect(page.getByText(/Halaman 2 dari/)).toBeVisible();
  }
  // Perubahan query pada halaman yang sama harus memuat filter baru.
  await page.evaluate(() => {
    window.location.hash = "/laporan?kategori=KARTU_IDENTITAS";
  });
  await expect(page.getByLabel("Kategori", { exact: true })).toHaveValue(
    "KARTU_IDENTITAS",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${web}/#/`);
  const menu = page.locator(".menu-toggle");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Cari barang", exact: true })
    .focus();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();
  await menu.click();
  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Cari barang", exact: true })
    .click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/#\/laporan$/);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    for (const route of ["/", "/laporan", "/masuk"]) {
      await page.goto(`${web}/#${route}`);
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} pada ${width}px`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${web}/#/`);
  await expect(page.locator(".home-grid .report-card").first()).toBeVisible();
  await screenshot(page, "08-beranda-mobile");
  expect(errors).toEqual([]);
});

test("tarik klaim, penolakan, dan pembatalan persetujuan memperbarui alur nyata", async ({
  browser,
}) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [finder, owner, staff] = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    const finderEmail = uniqueEmail(),
      ownerEmail = uniqueEmail();
    await register(finder, finderEmail);
    await login(finder, finderEmail);
    const created = await call(finder, "/api/laporan", {
      jenis: "PENEMUAN",
      kategori: "UMUM",
      namaBarang: `Dompet skenario ${randomUUID().slice(0, 8)}`,
      deskripsiPublik: "Dompet cokelat dekat meja belajar.",
      ciriPrivat: "Tanda bintang di lapisan dalam",
      kampus: "Limo",
      area: "Perpustakaan",
      detailLokasi: "Meja belajar",
      waktuKejadian: "2026-11-01T09:00:00",
      nomorWhatsapp: "081200000001",
    });
    expect(created.status).toBe(201);
    const foundId = created.data.id;
    await login(
      staff,
      process.env.FOUNDLY_E2E_PETUGAS_EMAIL,
      process.env.FOUNDLY_E2E_PETUGAS_PASSWORD,
    );
    expect(
      (
        await call(staff, `/api/petugas/laporan/${foundId}/terima`, {
          lokasiPenitipan: "Lemari uji pembatalan",
        })
      ).status,
    ).toBe(200);
    await register(owner, ownerEmail);
    await login(owner, ownerEmail);
    await owner.goto(`${web}/#/laporan/${foundId}/klaim`);
    await owner
      .getByLabel("Bukti kepemilikan 1", { exact: true })
      .fill("Tanda bintang di lapisan dalam");
    for (let i = 2; i <= 5; i++) {
      await owner
        .getByRole("button", { name: "Tambah bukti", exact: true })
        .click();
      await owner
        .getByLabel(`Bukti kepemilikan ${i}`, { exact: true })
        .fill(`Bukti tambahan privat ${i}`);
    }
    await expect(
      owner.getByRole("button", { name: "Tambah bukti", exact: true }),
    ).toBeDisabled();
    await owner
      .getByRole("button", { name: "Hapus bukti 2", exact: true })
      .click();
    await expect(
      owner.getByLabel("Bukti kepemilikan 2", { exact: true }),
    ).toHaveValue("Bukti tambahan privat 3");
    await owner.getByLabel("Saya yakin barang ini milik saya").check();
    await screenshot(owner, "09-form-klaim");
    await owner.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await owner.getByLabel("Nomor WhatsApp").fill("081200000001");
    await owner
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    await expect(owner).toHaveURL(/#\/klaim-saya$/);
    let claims = await call(owner, "/api/klaim");
    const first = claims.data.data[0];
    expect(first.bukti).toHaveLength(4);
    let card = owner.getByRole("article", {
      name: `Klaim #${first.id}`,
      exact: true,
    });
    await card.getByText("Tarik klaim ini", { exact: true }).click();
    await card
      .getByLabel("Alasan pembatalan")
      .fill("Ingin meninjau kembali bukti.");
    await card
      .getByRole("button", { name: "Batalkan klaim", exact: true })
      .click();
    await expect(card).toHaveCount(0);
    await owner
      .getByRole("main")
      .getByRole("link", { name: "Riwayat klaim" })
      .click();
    await expect(card.getByText("Dibatalkan", { exact: true })).toBeVisible();
    const second = await call(owner, "/api/klaim", {
      laporanTemuanId: foundId,
      bukti: ["Penjelasan yang perlu diperiksa kembali"],
      nomorWhatsapp: "081200000001",
    });
    expect(second.status).toBe(201);
    await staff.goto(`${web}/#/petugas`);
    // Tunggu antrean klaim selesai dimuat sebelum mengganti bentuk data ke penitipan.
    await expect(staff.locator(".queue-row").first()).toBeVisible();
    await staff
      .locator(".queue-row")
      .filter({ hasText: `#${second.data.id}` })
      .click();
    card = staff.getByRole("article", {
      name: `Klaim #${second.data.id}`,
      exact: true,
    });
    await card
      .getByRole("button", { name: "Mulai pemeriksaan", exact: true })
      .click();
    await card.getByLabel("Keputusan", { exact: true }).selectOption("false");
    await card
      .getByLabel("Alasan keputusan", { exact: true })
      .fill("Bukti belum cocok dengan barang yang diperiksa.");
    await card
      .getByRole("button", { name: "Simpan keputusan", exact: true })
      .click();
    await expect(card.getByText("Ditolak", { exact: true })).toBeVisible();
    await owner.reload();
    await expect(
      owner.getByText("Bukti belum cocok dengan barang yang diperiksa.", {
        exact: true,
      }),
    ).toBeVisible();
    const third = await call(owner, "/api/klaim", {
      laporanTemuanId: foundId,
      bukti: ["Tanda bintang dan isi kompartemen sesuai"],
      nomorWhatsapp: "081200000001",
    });
    expect(third.status).toBe(201);
    expect(
      (
        await call(
          staff,
          `/api/petugas/klaim/${third.data.id}/periksa`,
          undefined,
          "POST",
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await call(staff, `/api/petugas/klaim/${third.data.id}/keputusan`, {
          disetujui: true,
          alasan: "Bukti sesuai",
        })
      ).status,
    ).toBe(200);
    await staff.reload();
    await staff
      .locator(".queue-row")
      .filter({ hasText: `#${third.data.id}` })
      .click();
    card = staff.getByRole("article", {
      name: `Klaim #${third.data.id}`,
      exact: true,
    });
    await card
      .getByText("Batalkan persetujuan sebelum penyerahan", { exact: true })
      .click();
    await card
      .getByLabel("Alasan pembatalan")
      .fill("Pemohon membatalkan pengambilan.");
    await card
      .getByRole("button", { name: "Batalkan klaim", exact: true })
      .click();
    await expect(card.getByText("Dibatalkan", { exact: true })).toBeVisible();
    expect((await call(owner, `/api/laporan/${foundId}`)).data.status).toBe(
      "TERSEDIA",
    );
    await owner.goto(`${web}/#/laporan-saya`);
    await expect(
      owner.getByRole("heading", { name: "Belum ada laporan aktif" }),
    ).toBeVisible();
    for (const page of [owner, staff]) {
      await page.setViewportSize({ width: 320, height: 900 });
      for (const route of [
        "/laporan/baru",
        "/klaim-saya",
        "/riwayat",
        ...(page === staff ? ["/petugas"] : []),
      ]) {
        await page.goto(`${web}/#${route}`);
        await expect(page.locator("main h1")).toBeVisible();
        await expect(
          page.getByText("Memuat data…", { exact: true }),
        ).toHaveCount(0);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          route,
        ).toBe(true);
      }
    }
    await owner.goto(`${web}/#/laporan/${foundId}/klaim`);
    await expect(
      owner.getByLabel("Bukti kepemilikan 1", { exact: true }),
    ).toBeVisible();
    expect(
      await owner.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await screenshot(staff, "10-petugas-mobile");
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test("alur GUI nyata: laporan, penitipan, bukti, pemeriksaan, keputusan, dan penyerahan", async ({
  browser,
}) => {
  const staffEmail = process.env.FOUNDLY_E2E_PETUGAS_EMAIL;
  const staffPassword = process.env.FOUNDLY_E2E_PETUGAS_PASSWORD;
  expect(
    staffEmail,
    "Isi environment akun petugas dari bootstrap lokal.",
  ).toBeTruthy();
  expect(
    staffPassword,
    "Password petugas harus diberikan melalui environment.",
  ).toBeTruthy();
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [finder, owner, staff, publicPage] = await Promise.all(
      contexts.map((c) => c.newPage()),
    );
    const finderEmail = uniqueEmail(),
      ownerEmail = uniqueEmail();
    const name = `Headphone kampus ${randomUUID().slice(0, 8)}`;
    const secret = `Tanda dalam RAHASIA-BROWSER-${randomUUID().slice(0, 8)}`;
    await register(finder, finderEmail, "Penemu Uji Browser");
    await login(finder, finderEmail);
    const foundId = await report(finder, { kind: "PENEMUAN", name, secret });
    await expect(
      finder.getByRole("link", { name: "Kelola laporan", exact: true }),
    ).toBeVisible();
    await screenshot(finder, "02-detail-menunggu-penitipan");
    await register(owner, ownerEmail, "Pemilik Uji Browser");
    await login(owner, ownerEmail);
    const lostId = await report(owner, {
      kind: "KEHILANGAN",
      name: `${name} hilang`,
      secret: "Nomor pada kotak pembelian",
    });
    await login(staff, staffEmail, staffPassword);
    await staff.goto(`${web}/#/petugas`);
    await staff
      .getByRole("button", { name: "Penitipan barang", exact: true })
      .click();
    await staff.locator(".queue-row").filter({ hasText: name }).click();
    const deposit = staff.getByRole("article", {
      name: `Penitipan #${foundId}`,
      exact: true,
    });
    await deposit
      .getByLabel("Lokasi penitipan", { exact: false })
      .fill("Ruang petugas FIK, lemari A");
    await deposit
      .getByRole("button", { name: "Terima penitipan", exact: true })
      .click();
    await expect(
      deposit.getByRole("button", { name: "Terima penitipan", exact: true }),
    ).toHaveCount(0);
    await owner.goto(`${web}/#/laporan/${foundId}`);
    await owner
      .getByRole("link", { name: "Ini barang saya", exact: true })
      .click();
    await owner
      .getByLabel("Tautkan laporan kehilangan (opsional)")
      .selectOption(String(lostId));
    await owner
      .getByLabel("Bukti kepemilikan 1", { exact: true })
      .fill(secret + ", sesuai kotak milik saya.");
    await owner
      .getByRole("button", { name: "Tambah bukti", exact: true })
      .click();
    await owner
      .getByLabel("Bukti kepemilikan 2", { exact: true })
      .fill("Bukti pembelian tersedia untuk diperiksa langsung.");
    await owner.getByLabel("Saya yakin barang ini milik saya").check();
    await owner.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await owner.getByLabel("Nomor WhatsApp").fill("081200000001");
    await owner
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    await expect(owner).toHaveURL(/#\/klaim-saya$/);
    const mine = await call(owner, "/api/klaim");
    const claimId = mine.data.data.find((k) => k.temuan.id === foundId).id;
    await expect(
      owner.getByRole("article", { name: `Klaim #${claimId}`, exact: true }),
    ).toBeVisible();
    await owner.goto(`${web}/#/laporan/${foundId}`);
    await owner
      .getByRole("link", { name: "Ini barang saya", exact: true })
      .click();
    await owner
      .getByLabel("Bukti kepemilikan 1", { exact: true })
      .fill("Percobaan klaim ganda");
    await owner.getByLabel("Saya yakin barang ini milik saya").check();
    await owner.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await owner.getByLabel("Nomor WhatsApp").fill("081200000001");
    await owner
      .getByRole("button", { name: "Kirim ke penemu", exact: true })
      .click();
    await expect(owner.getByRole("alert")).toContainText(
      "sudah memiliki klaim aktif",
    );
    await publicPage.goto(`${web}/#/laporan`);
    await publicPage.getByLabel("Kata kunci").fill(name);
    await publicPage
      .getByRole("button", { name: "Cari barang", exact: true })
      .click();
    await expect(
      publicPage.getByRole("link", { name: `Buka ${name}`, exact: true }),
    ).toBeVisible();
    const publicData = await call(publicPage, `/api/laporan/${foundId}`);
    expect(JSON.stringify(publicData.data)).not.toMatch(
      /"ciriPrivat"|"pelapor"|"bukti":/,
    );
    expect(JSON.stringify(publicData.data)).not.toContain(secret);
    expect(JSON.stringify(publicData.data)).not.toContain(finderEmail);
    expect((await call(finder, `/api/klaim/${claimId}`)).status).toBe(403);
    await screenshot(publicPage, "03-pencarian-publik");
    await staff
      .getByRole("button", { name: "Pemeriksaan klaim", exact: true })
      .click();
    await staff.locator(".queue-row").filter({ hasText: name }).click();
    const card = staff.getByRole("article", {
      name: `Klaim #${claimId}`,
      exact: true,
    });
    await card
      .getByRole("button", { name: "Lihat ciri privat pembanding" })
      .click();
    await expect(card.getByText(secret, { exact: true })).toBeVisible();
    await card
      .getByRole("button", { name: "Mulai pemeriksaan", exact: true })
      .click();
    await card.getByLabel("Keputusan", { exact: true }).selectOption("false");
    await card
      .getByRole("button", { name: "Simpan keputusan", exact: true })
      .click();
    await expect(card.locator("textarea:invalid")).toBeVisible();
    await card.getByLabel("Keputusan", { exact: true }).selectOption("true");
    await card
      .getByLabel("Alasan keputusan", { exact: false })
      .fill("Ciri tersembunyi dan bukti sesuai pemeriksaan.");
    await card
      .getByRole("button", { name: "Simpan keputusan", exact: true })
      .click();
    await expect(card.getByText("Disetujui", { exact: true })).toBeVisible();
    await card
      .getByLabel("Catatan penyerahan", { exact: true })
      .fill("Identitas penerima diperiksa di kampus.");
    await card
      .getByLabel("Identitas penerima dan barang telah diperiksa.")
      .check();
    await screenshot(staff, "04-petugas-sebelum-penyerahan");
    await card
      .getByRole("button", { name: "Catat penyerahan", exact: true })
      .click();
    await expect(card.getByText("Selesai", { exact: true })).toBeVisible();
    expect((await call(owner, `/api/laporan/${lostId}`)).data.status).toBe(
      "SELESAI",
    );
    expect((await call(publicPage, `/api/laporan/${foundId}`)).status).toBe(
      404,
    );
    await owner.goto(`${web}/#/riwayat`);
    await expect(
      owner.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await screenshot(owner, "05-riwayat-penyerahan");
    await publicPage.setViewportSize({ width: 390, height: 844 });
    await publicPage.goto(`${web}/#/laporan?jenis=PENEMUAN`);
    await publicPage.getByLabel("Kata kunci").fill(name);
    await publicPage
      .getByRole("button", { name: "Cari barang", exact: true })
      .click();
    await expect(
      publicPage.getByText("Belum ada laporan yang cocok"),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("link", { name: `Buka ${name}`, exact: true }),
    ).toHaveCount(0);
    await screenshot(publicPage, "06-pencarian-mobile");
    expect(
      await publicPage.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});

test("hostname, CORS, cookie HttpOnly/SameSite, dan CSRF diuji di browser", async ({
  page,
  context,
}) => {
  const email = uniqueEmail();
  await register(page, email);
  await login(page, email);
  const localCookie = (await context.cookies(api)).find(
    (c) => c.name === "FOUNDLY_SESSION",
  );
  expect(localCookie.httpOnly).toBe(true);
  expect(localCookie.sameSite).toBe("Lax");
  expect((await call(page, "/api/auth/me")).status).toBe(200);
  const noToken = await page.evaluate(
    async (base) =>
      (
        await fetch(`${base}/api/laporan`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        })
      ).status,
    api,
  );
  expect(noToken).toBe(403);
  await login(page, email, password, "http://127.0.0.1:5173");
  expect(
    (
      await call(
        page,
        "/api/auth/me",
        undefined,
        "GET",
        "http://127.0.0.1:8081",
      )
    ).status,
  ).toBe(200);
  await page.goto(`${web}/#/laporan`);
  expect((await call(page, "/api/auth/me")).status).toBe(200);
  // Cookie 127.0.0.1 memang sudah ada; XHR dari localhost tetap cross-site.
  expect(
    (
      await call(
        page,
        "/api/auth/me",
        undefined,
        "GET",
        "http://127.0.0.1:8081",
      )
    ).status,
  ).toBe(401);
});

test("keadaan loading/kosong/gagal dan sesi berakhir ditampilkan", async ({
  page,
}) => {
  await page.route(`${api}/api/laporan?**`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    await route.continue();
  });
  await page.goto("/#/laporan");
  await expect(page.getByText("Memuat data…")).toBeVisible();
  await page.getByLabel("Kata kunci").fill(`tidak-ada-${randomUUID()}`);
  await page.getByRole("button", { name: "Cari barang", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Belum ada laporan yang cocok" }),
  ).toBeVisible();
  await page.unroute(`${api}/api/laporan?**`);
  await page.route(`${api}/api/laporan?**`, (route) =>
    route.abort("connectionfailed"),
  );
  await page.getByRole("button", { name: "Cari barang", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Tidak dapat menghubungi Foundly",
  );
  await page.unroute(`${api}/api/laporan?**`);
  const email = uniqueEmail();
  await register(page, email);
  await login(page, email);
  await page.goto("/#/laporan/baru");
  expect((await call(page, "/api/auth/logout", undefined, "POST")).status).toBe(
    204,
  );
  await page.getByLabel("Nomor WhatsApp").fill("081200000001");
  await page.getByLabel("Nama barang", { exact: true }).fill("Barang uji sesi");
  await page
    .getByLabel("Deskripsi publik", { exact: true })
    .fill("Deskripsi uji");
  await page.getByLabel("Ciri privat", { exact: false }).fill("Ciri uji");
  await page.getByLabel("Kampus", { exact: true }).fill("Limo");
  await page.getByLabel("Area / gedung", { exact: true }).fill("FIK");
  await page.getByLabel("Detail lokasi", { exact: true }).fill("Meja");
  await page
    .getByLabel("Waktu kejadian (WIB)", { exact: true })
    .fill("2026-11-01T09:00");
  await page
    .getByLabel("Saya akan memeriksa bukti sebelum mengembalikan barang")
    .check();
  await page
    .getByLabel(
      "Saya memastikan informasi laporan benar dan deskripsi publik tidak membuka ciri rahasia.",
    )
    .check();
  await page
    .getByRole("button", { name: "Terbitkan laporan", exact: true })
    .click();
  await expect(
    page.getByText("Sesi berakhir. Silakan masuk kembali untuk melanjutkan.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Masuk untuk melanjutkan" }),
  ).toBeVisible();
});
