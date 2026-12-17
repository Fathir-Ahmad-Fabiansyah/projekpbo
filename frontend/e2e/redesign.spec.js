import { itemPhoto } from "./photo-fixture.js";
import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

// Fixture hanya untuk browser lokal; data contoh ini tidak dikirim ke produksi
const reports = [
  {
    id: 1,
    namaBarang: "Kartu mahasiswa",
    jenis: "PENEMUAN",
    kategori: "KARTU_IDENTITAS",
    kampus: "Pondok Labu",
    area: "Perpustakaan",
    status: "TERSEDIA",
  },
  {
    id: 2,
    namaBarang: "Earphone putih",
    jenis: "KEHILANGAN",
    kategori: "ELEKTRONIK",
    kampus: "Limo",
    area: "Kantin",
    status: "AKTIF",
  },
  {
    id: 3,
    namaBarang: "Totebag krem",
    jenis: "PENEMUAN",
    kategori: "TAS_DOMPET",
    kampus: "Pondok Labu",
    area: "Ruang kelas",
    status: "MENUNGGU_PENITIPAN",
  },
].map((r) => ({
  ...r,
  deskripsiPublik: "Deskripsi publik barang untuk pengujian tampilan",
  detailLokasi: "Meja dekat pintu",
  waktuKejadian: "2026-12-09T09:00:00",
  panduanBuktiKlaim: "Jelaskan ciri khusus yang diketahui pemilik",
}));

const apiPattern = /^https?:\/\/[^/]+\/api\//;

async function fixture(
  page,
  {
    authenticated = false,
    role = "PENGGUNA",
    empty = false,
    failing = false,
  } = {},
) {
  let user = authenticated
    ? { id: 5, nama: "Pengguna Uji", email: "contoh@example.test", peran: role }
    : null;
  const writes = [];
  const reads = [];
  await page.route(apiPattern, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const json = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (request.method() === "POST") {
      writes.push({
        path,
        body: request.postData() ? request.postDataJSON() : null,
        csrf: request.headers()["x-csrf-token"],
      });
      if (path === "/api/auth/register") return json({ id: 8 }, 201);
      if (path === "/api/auth/login") {
        user = {
          id: 8,
          nama: "Pengguna Uji",
          email: "contoh@example.test",
          peran: role,
        };
        return json(user);
      }
      if (path === "/api/auth/logout") {
        user = null;
        return route.fulfill({ status: 204 });
      }
      return json({ detail: "Endpoint fixture tidak didukung" }, 400);
    }
    reads.push(request.url());
    if (path === "/api/auth/me")
      return json(user || { detail: "Login diperlukan" }, user ? 200 : 401);
    if (path === "/api/auth/csrf")
      return json({ headerName: "X-CSRF-TOKEN", token: "csrf-fixture" });
    if (path === "/api/auth/google/config") return json({ enabled: false });
    if (path === "/api/laporan") {
      if (failing)
        return json({ detail: "Katalog sementara tidak tersedia" }, 503);
      const p = url.searchParams;
      const size = Number(p.get("size") || 6),
        page = Number(p.get("page") || 0);
      const filtered = empty
        ? []
        : reports.filter(
            (r) =>
              (!p.get("jenis") || r.jenis === p.get("jenis")) &&
              (!p.get("kategori") || r.kategori === p.get("kategori")) &&
              (!p.get("kampus") || r.kampus === p.get("kampus")) &&
              (!p.get("kataKunci") ||
                r.namaBarang
                  .toLowerCase()
                  .includes(p.get("kataKunci").toLowerCase())),
          );
      return json({
        data: filtered.slice(page * size, (page + 1) * size),
        totalElements: filtered.length,
        page,
        size,
      });
    }
    if (/^\/api\/laporan\/\d+$/.test(path))
      return json(reports.find((r) => r.id === Number(path.split("/").pop())));
    return json({ data: [], totalElements: 0, page: 0, size: 100 });
  });
  return { writes, reads };
}

for (const scenario of [
  {
    name: "tanpa laporan kehilangan aktif",
    eligible: false,
    unavailable: false,
  },
  {
    name: "dengan laporan kehilangan aktif",
    eligible: true,
    unavailable: false,
  },
  {
    name: "saat daftar laporan tidak bisa dimuat",
    eligible: false,
    unavailable: true,
  },
]) {
  test(`form klaim ${scenario.name} tetap bisa dikirim`, async ({ page }) => {
    const { writes } = await fixture(page, { authenticated: true });
    const active = reports[1];
    const own = [
      reports[0],
      { ...active, id: 99, namaBarang: "Laporan selesai", status: "SELESAI" },
      ...(scenario.eligible ? [active] : []),
    ];
    await page.route("**/api/akun/laporan?**", (route) =>
      scenario.unavailable
        ? route.fulfill({
            status: 503,
            json: { detail: "Daftar tidak tersedia" },
          })
        : route.fulfill({ json: { data: own, totalElements: own.length } }),
    );
    await page.route("**/api/klaim", (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      const multipart = route.request().postDataBuffer().toString();
      const match = multipart.match(/\r\n\r\n(\{[^\r\n]+\})\r\n/);
      writes.push({ path: "/api/klaim", body: JSON.parse(match[1]) });
      return route.fulfill({ status: 201, json: { id: 8 } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const reportList = page.waitForResponse(/\/api\/akun\/laporan\?/);
    await page.goto("/#/laporan/1/klaim");
    await reportList;
    const form = page.getByRole("form", { name: "Form permintaan barang" });
    const select = form.getByRole("combobox", {
      name: /Tautkan laporan kehilangan/,
    });
    if (scenario.eligible) {
      await expect(select.getByRole("option")).toHaveCount(2);
      await expect(select).toHaveValue("");
      await select.selectOption(String(active.id));
    } else {
      await expect(select).toHaveCount(0);
    }
    await expect(form.getByRole("alert")).toHaveCount(0);
    const proof = "Ada goresan di sudut kanan bawah";
    await form.getByLabel("Bukti kepemilikan 1").fill(proof);
    await form.getByLabel("Foto barang (wajib)").setInputFiles(itemPhoto);
    await form.getByLabel("Nomor WhatsApp").fill("081200000001");
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Kirim ke penemu" }).click();
    await expect(page).toHaveURL(/#\/klaim-saya$/);
    expect(writes.at(-1)).toMatchObject({
      path: "/api/klaim",
      body: {
        laporanTemuanId: 1,
        laporanKehilanganId: scenario.eligible ? active.id : null,
        bukti: [proof],
      },
    });
  });
}

test("riwayat memisahkan klaim ditolak, diterima, dan laporan tertutup di ponsel", async ({
  page,
}) => {
  await fixture(page, { authenticated: true });
  const rejected = {
    id: 31,
    temuan: reports[0],
    status: "DITOLAK",
    diajukanAt: "2026-12-17T18:23:00",
    alasanKeputusan: "Warna jahitan berbeda",
    bukti: ["Ciri khusus pada bagian dalam barang"],
  };
  const accepted = {
    ...rejected,
    id: 32,
    status: "SELESAI",
    alasanKeputusan: null,
  };
  const active = {
    ...rejected,
    id: 33,
    status: "DISETUJUI",
    alasanKeputusan: null,
  };
  const closed = {
    id: 42,
    namaBarang: "Tas kuning",
    jenis: "KEHILANGAN",
    kampus: "Limo",
    area: "Kantin",
    status: "SELESAI",
    ditutupAt: "2026-12-17T19:00:00",
  };
  await page.route("**/api/klaim?**", (route) =>
    route.fulfill({
      json: { data: [active, accepted, rejected], totalElements: 3 },
    }),
  );
  await page.route("**/api/akun/laporan/riwayat?**", (route) =>
    route.fulfill({ json: { data: [closed], totalElements: 1 } }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/klaim-saya");
  const card = (id) =>
    page.getByRole("article", { name: "Klaim #" + id, exact: true });
  await expect(
    page.getByRole("heading", { name: "Menunggu penyerahan", exact: true }),
  ).toBeVisible();
  await expect(card(33)).toBeVisible();
  await expect(card(31)).toHaveCount(0);
  await expect(card(32)).toHaveCount(0);
  await page
    .getByRole("main")
    .getByRole("link", { name: "Riwayat klaim" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Riwayat klaim", exact: true }),
  ).toBeVisible();
  await expect(card(31).getByText("Warna jahitan berbeda")).toBeVisible();
  await expect(card(32).getByText("Diterima", { exact: true })).toBeVisible();
  await expect(card(33)).toHaveCount(0);
  const outcomes = page.getByRole("group", { name: "Hasil klaim" });
  await outcomes.getByRole("button", { name: "Ditolak" }).click();
  await expect(card(31)).toBeVisible();
  await expect(card(32)).toHaveCount(0);
  await outcomes.getByRole("button", { name: "Diterima" }).click();
  await expect(card(32)).toBeVisible();
  await expect(card(31)).toHaveCount(0);
  const historyNav = page.getByRole("navigation", { name: "Jenis riwayat" });
  await expect(historyNav.getByRole("link")).toHaveCount(2);
  await historyNav.getByRole("link", { name: "Riwayat laporan" }).click();
  await expect(
    page.getByRole("heading", { name: "Riwayat laporan", exact: true }),
  ).toBeVisible();
  await expect(
    historyNav.getByRole("link", { name: "Riwayat laporan" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Tas kuning" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Cara kerja", exact: true }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("beranda dan katalog memakai filter API serta membuka detail data asli response", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.goto("/#/");
  await expect(page.locator(".home-grid .report-card")).toHaveCount(3);
  await expect(page.locator(".context-ribbon")).toHaveCount(0);
  await expect(page.locator(".landing-hero img")).toHaveCount(0);
  await expect(
    page
      .locator(".header-account")
      .getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Barang apa yang kamu cari?").fill("Earphone");
  await page.getByLabel("Lokasi kampus").selectOption("Limo");
  await page.getByRole("button", { name: "Cari barang", exact: true }).click();
  await expect(page).toHaveURL(/#\/laporan\?/);
  await expect(page.locator(".report-card")).toHaveCount(1);
  expect(
    state.reads.some(
      (u) =>
        new URL(u).searchParams.get("kataKunci") === "Earphone" &&
        new URL(u).searchParams.get("kampus") === "Limo",
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Buka Earphone putih" }).click();
  await expect(
    page.getByRole("heading", { name: "Earphone putih", exact: true }),
  ).toBeVisible();
  await page.goto("/#/laporan?kategori=KARTU_IDENTITAS");
  await expect(page.getByLabel("Kategori", { exact: true })).toHaveValue(
    "KARTU_IDENTITAS",
  );
  await expect(page.locator(".report-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Reset filter" }).click();
  await expect(page.locator(".report-card")).toHaveCount(3);
  await page.goto("/#/");
  await page.getByRole("link", { name: "Tas & dompet", exact: true }).click();
  await expect(page.getByLabel("Kategori", { exact: true })).toHaveValue(
    "TAS_DOMPET",
  );
  await expect(page.locator(".report-card")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Buka Totebag krem" }),
  ).toBeVisible();
  expect(state.writes).toEqual([]);
});

for (const { name, destination, heading } of [
  {
    name: "Aku kehilangan barang",
    destination: "/temuan",
    heading: "Barang temuan di kampus",
  },
  {
    name: "Aku menemukan barang",
    destination: "/kehilangan",
    heading: "Barang hilang di kampus",
  },
]) {
  test(`aksi "${name}" membuka login langsung dan melanjutkan ke tujuan`, async ({
    page,
  }) => {
    await fixture(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/");
    const action = page.getByRole("link", { name: new RegExp(name) });
    const loginHash = `#/masuk?next=${encodeURIComponent(destination)}`;
    await expect(action.getByText("Masuk", { exact: true })).toBeVisible();
    await expect(action).toHaveAttribute("href", loginHash);
    await action.click();
    await expect(page).toHaveURL((url) => url.hash === loginHash);
    const login = page.getByRole("form", { name: "Form masuk" });
    await expect(login).toBeVisible();
    await login.getByLabel("Email atau username").fill("contoh@example.test");
    await login.getByLabel("Password", { exact: true }).fill("PasswordUji123");
    await login
      .getByRole("button", { name: "Masuk ke Foundly", exact: true })
      .click();
    await expect(page).toHaveURL((url) => url.hash === `#${destination}`);
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await page.goto("/#/");
    await expect(action).toHaveAttribute("href", `#${destination}`);
    await action.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL((url) => url.hash === `#${destination}`);
  });
}

test("masuk dan daftar terpisah, mempertahankan next, dan mengirim payload dengan CSRF", async ({
  page,
}) => {
  const { writes } = await fixture(page);
  await page.goto("/#/masuk?next=%2Flaporan-saya");
  await expect(page.getByRole("form")).toHaveCount(1);
  await page.getByRole("link", { name: "Daftar sekarang" }).click();
  await expect(page).toHaveURL(/#\/daftar\?next=%2Flaporan-saya$/);
  const register = page.getByRole("form", { name: "Form pendaftaran" });
  await expect(page.getByRole("form")).toHaveCount(1);
  await register.getByLabel("Nama lengkap").fill("Pengguna Uji");
  await register
    .getByLabel("Email", { exact: true })
    .fill("contoh@example.test");
  await register.getByLabel("Password", { exact: true }).fill("PasswordUji123");
  await page.getByRole("button", { name: "Tampilkan password" }).click();
  await expect(
    register.getByLabel("Password", { exact: true }),
  ).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Sembunyikan password" }).click();
  await register.getByRole("checkbox").check();
  await register
    .getByRole("button", { name: "Buat akun", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/masuk\?next=%2Flaporan-saya$/);
  const login = page.getByRole("form", { name: "Form masuk" });
  await login
    .getByLabel("Email atau username", { exact: true })
    .fill("contoh@example.test");
  await login.getByLabel("Password", { exact: true }).fill("PasswordUji123");
  await login
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/laporan-saya$/);
  await expect(
    page.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeVisible();
  expect(writes).toEqual([
    {
      path: "/api/auth/register",
      csrf: "csrf-fixture",
      body: {
        nama: "Pengguna Uji",
        email: "contoh@example.test",
        password: "PasswordUji123",
      },
    },
    {
      path: "/api/auth/login",
      csrf: "csrf-fixture",
      body: { email: "contoh@example.test", password: "PasswordUji123" },
    },
  ]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test("tujuan next eksternal ditolak dan tujuan petugas tetap tersedia", async ({
  page,
}) => {
  await fixture(page);
  await page.goto("/#/masuk?next=%2F%2Fexample.com");
  await expect(
    page.getByRole("link", { name: "Daftar sekarang" }),
  ).toHaveAttribute("href", "#/daftar");
  await page.goto("/#/masuk?next=%2Fpetugas");
  await expect(page.getByRole("form", { name: "Form masuk" })).toBeVisible();
  await expect(page).toHaveURL(/next=%2Fpetugas$/);
});

test("keadaan kosong dan gagal dimuat jelas tanpa data contoh di UI produksi", async ({
  page,
}) => {
  await fixture(page, { empty: true });
  await page.goto("/#/");
  await expect(
    page.getByRole("heading", { name: "Belum ada laporan terbaru" }),
  ).toBeVisible();
  await expect(page.locator(".report-card")).toHaveCount(0);
  await page.unroute(apiPattern);
  await fixture(page, { failing: true });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "Katalog sementara tidak tersedia",
  );
  await expect(
    page.getByRole("button", { name: "Coba muat laporan lagi" }),
  ).toBeVisible();
});

test("tujuh halaman responsif, menu ponsel, keyboard dan screenshot", async ({
  page,
}) => {
  await fixture(page, { authenticated: true });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const paths = [
    "/",
    "/laporan",
    "/laporan/1",
    "/masuk",
    "/daftar",
    "/laporan/baru",
    "/riwayat/laporan",
  ];
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    for (const path of paths) {
      await page.goto(`/#${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      // Memastikan data/layout route saat ini selesai sebelum pengukuran
      if (path === "/")
        await expect(page.locator(".home-grid .report-card")).toHaveCount(3);
      if (path === "/laporan")
        await expect(page.locator(".report-card")).toHaveCount(3);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path} at ${width}px`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Cari barang", exact: true })
    .focus();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Riwayat", exact: true })
    .click();
  await expect(page.locator(".menu-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  expect(errors).toEqual([]);
  const dir = "../.local/redesign-react";
  await mkdir(dir, { recursive: true });
  for (const [name, path, width] of [
    ["home-desktop", "/", 1440],
    ["home-mobile", "/", 390],
    ["catalog-desktop", "/laporan", 1440],
  ]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`/#${path}`);
    await expect(page.locator(".report-card").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
  }
});

test("form akun sederhana tanpa navbar atau panel samping tetap responsif", async ({
  page,
}) => {
  await fixture(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    for (const path of ["/masuk", "/daftar"]) {
      await page.goto(`/#${path}`);
      await expect(page.locator(".account-form h1")).toBeVisible();
      await expect(page.getByRole("form")).toHaveCount(1);
      await expect(
        page.locator(".site-header, .site-footer, .account-story"),
      ).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path} at ${width}px`,
      ).toBe(true);
    }
  }
  await mkdir("../.local/redesign-react", { recursive: true });
  await page.goto("/#/masuk");
  await page.screenshot({
    path: "../.local/redesign-react/login-desktop.png",
    fullPage: true,
  });
});

test("form login menerima username admin tanpa validasi email browser", async ({
  page,
}) => {
  const { writes } = await fixture(page, { role: "PETUGAS" });
  await page.goto("/#/masuk?next=%2Fpetugas");
  const form = page.getByRole("form", { name: "Form masuk" });
  await form
    .getByLabel("Email atau username", { exact: true })
    .fill("admin_uji_browser");
  await form.getByLabel("Password", { exact: true }).fill("PasswordFixture123");
  await form
    .getByRole("button", { name: "Masuk ke Foundly", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/petugas$/);
  expect(writes[0]).toEqual({
    path: "/api/auth/login",
    csrf: "csrf-fixture",
    body: { email: "admin_uji_browser", password: "PasswordFixture123" },
  });
});
