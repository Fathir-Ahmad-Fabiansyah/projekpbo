import { test, expect } from "@playwright/test";

// Provider dan API di-mock di suite UI ini. Verifikasi JWT/CSRF/session nyata
// berada di pengujian Java; suite ini tidak mengklaim login Google live.
async function fixture(
  page,
  {
    enabled = true,
    authenticated = false,
    conflict = false,
    corsRejected = false,
    scriptFails = false,
    photo = null,
  } = {},
) {
  let user = authenticated
    ? {
        id: 1,
        nama: "Pengguna Uji",
        email: "contoh@example.test",
        peran: "PENGGUNA",
      }
    : null;
  let linked = false;
  const writes = [];
  const nonces = [];
  let scripts = 0;
  await page.route(/^https?:\/\/[^/]+\/api\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (status, body) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (path === "/api/auth/me")
      return json(user ? 200 : 401, user || { detail: "Login diperlukan." });
    if (path === "/api/auth/csrf")
      return json(200, { headerName: "X-CSRF-TOKEN", token: "csrf-uji" });
    if (path === "/api/auth/google/config") {
      const nonce = `nonce-${nonces.length + 1}`;
      nonces.push(nonce);
      return json(200, {
        enabled,
        linked,
        clientId: "test-web.apps.googleusercontent.com",
        nonce,
      });
    }
    if (path === "/api/auth/google/login" || path === "/api/auth/google/link") {
      writes.push({
        path,
        body: route.request().postDataJSON(),
        csrf: route.request().headers()["x-csrf-token"],
      });
      if (corsRejected)
        return route.fulfill({
          status: 403,
          contentType: "text/plain",
          body: "Invalid CORS request",
        });
      if (conflict)
        return json(409, {
          detail:
            "Email sudah punya akun Foundly. Masuk dengan password, lalu pilih Hubungkan Google di halaman Masuk.",
        });
      if (path.endsWith("/link")) {
        linked = true;
        user.fotoProfil = photo;
        return route.fulfill({ status: 204 });
      }
      user = {
        id: 1,
        nama: "Pengguna Google",
        email: "contoh@example.test",
        peran: "PENGGUNA",
        fotoProfil: photo,
      };
      return json(200, user);
    }
    return json(200, { data: [], page: 0, size: 20, totalElements: 0 });
  });
  await page.route("https://accounts.google.com/gsi/client*", async (route) => {
    scripts++;
    if (scriptFails) return route.abort();
    return route.fulfill({
      contentType: "application/javascript",
      body: `
      window.google = { accounts: { id: {
        initialize(options) { window.__googleOptions = options; window.__googleNonces = [...(window.__googleNonces || []), options.nonce]; },
        renderButton(element, options) { window.__googleButtonOptions = options; const button = document.createElement('button'); button.textContent = 'Lanjutkan dengan Google'; button.style.width = options.width + 'px'; button.onclick = () => window.__googleOptions.callback({credential:'credential-provider-uji'}); element.appendChild(button); }
      } } };
    `,
    });
  });
  await page.goto("/#/masuk");
  return { writes, nonces, scripts: () => scripts };
}

test("Google callback mengirim credential dengan CSRF, lalu masuk dan meneruskan next", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.goto("/#/masuk?next=%2Flaporan-saya");
  await page
    .getByRole("button", { name: "Lanjutkan dengan Google", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/laporan-saya$/);
  await expect(
    page.getByText("Selamat datang, Pengguna Google.", { exact: true }),
  ).toBeVisible();
  expect(state.writes).toEqual([
    {
      path: "/api/auth/google/login",
      body: { credential: "credential-provider-uji" },
      csrf: "csrf-uji",
    },
  ]);
  expect(
    await page.evaluate(() => ({
      local: { ...localStorage },
      session: { ...sessionStorage },
    })),
  ).toEqual({ local: {}, session: {} });
});

test("avatar Google tampil setelah login dan refresh, lalu memakai inisial jika foto gagal", async ({
  page,
}) => {
  const photo = "https://lh3.googleusercontent.com/a/avatar-fixture";
  await page.route(photo, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#4d563c"/></svg>',
    }),
  );
  await fixture(page, { photo });
  await page
    .getByRole("button", { name: "Lanjutkan dengan Google", exact: true })
    .click();
  const avatar = page.getByRole("link", {
    name: "Akun Pengguna Google",
    exact: true,
  });
  await expect(avatar.locator("img")).toHaveAttribute("src", photo);
  await expect
    .poll(() => avatar.locator("img").evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.reload();
  await expect(avatar.locator("img")).toBeVisible();
  await page.unroute(photo);
  await page.route(photo, (route) => route.abort());
  await page.reload();
  await expect(avatar).toHaveText("P");
  await expect(avatar.locator("img")).toHaveCount(0);
});

test("akun lama mendapat penjelasan, form password tetap ada dan nonce diperbarui", async ({
  page,
}) => {
  const state = await fixture(page, { conflict: true });
  await page
    .getByRole("button", { name: "Lanjutkan dengan Google", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Masuk dengan password");
  await expect(
    page
      .getByRole("form", { name: "Form masuk" })
      .getByLabel("Password", { exact: true }),
  ).toBeVisible();
  await expect.poll(() => state.nonces.length).toBeGreaterThan(1);
  await expect
    .poll(() => page.evaluate(() => window.__googleNonces.length))
    .toBeGreaterThan(1);
  expect(state.writes).toHaveLength(1);
});

test("penolakan origin saat Google login tidak menampilkan sesi berakhir", async ({
  page,
}) => {
  const state = await fixture(page, { corsRejected: true });
  await page
    .getByRole("button", { name: "Lanjutkan dengan Google", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Alamat web ini belum diizinkan",
  );
  await expect(page.getByText(/Sesi berakhir/)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Masuk ke Foundly", exact: true }),
  ).toBeVisible();
  expect(state.writes).toHaveLength(1);
});

test("Google tidak aktif: password tetap tersedia tanpa memuat script Google", async ({
  page,
}) => {
  const state = await fixture(page, { enabled: false });
  await expect(
    page.getByRole("button", { name: "Masuk ke Foundly", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Menyiapkan pilihan login…")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Lanjutkan dengan Google", exact: true }),
  ).toHaveCount(0);
  expect(state.scripts()).toBe(0);
});

test("script Google gagal: bantuan dan pilihan password tetap terbaca", async ({
  page,
}) => {
  await fixture(page, { scriptFails: true });
  await expect(page.getByRole("alert")).toContainText(
    "Google belum dapat dimuat",
  );
  await expect(
    page.getByRole("button", { name: "Coba muat ulang Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Masuk ke Foundly", exact: true }),
  ).toBeVisible();
});

test("akun login dapat menghubungkan Google; status tetap terlihat setelah reload", async ({
  page,
}) => {
  const state = await fixture(page, { authenticated: true });
  await expect(
    page.getByRole("heading", { name: "Hubungkan Google", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Lanjutkan dengan Google", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Google sudah terhubung", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Google sudah terhubung", exact: true }),
  ).toBeVisible();
  expect(state.writes[0].path).toBe("/api/auth/google/link");
  expect(state.writes[0].csrf).toBe("csrf-uji");
});

test("Daftar memakai teks resmi signup dan callback meneruskan tujuan klaim", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.goto("/#/daftar?next=%2Flaporan%2F1%2Fklaim");
  const button = page.getByRole("button", {
    name: "Lanjutkan dengan Google",
    exact: true,
  });
  await expect(button).toBeVisible();
  expect(await page.evaluate(() => window.__googleButtonOptions.text)).toBe(
    "signup_with",
  );
  await expect(page.getByRole("form")).toHaveCount(1);
  await button.click();
  await expect(page).toHaveURL(/#\/laporan\/1\/klaim$/);
  expect(state.writes).toEqual([
    {
      path: "/api/auth/google/login",
      body: { credential: "credential-provider-uji" },
      csrf: "csrf-uji",
    },
  ]);
});

test("tombol GIS mengikuti perubahan lebar tanpa mengganti nonce atau menumpuk tombol", async ({
  page,
}) => {
  await fixture(page);
  await expect(
    page.getByRole("button", { name: "Lanjutkan dengan Google", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => window.__googleButtonOptions.text)).toBe(
    "signin_with",
  );
  const originalNonceCount = await page.evaluate(
    () => window.__googleNonces.length,
  );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            window.__googleButtonOptions.width <=
            document.querySelector(".google-button").clientWidth,
        ),
      )
      .toBe(true);
    await expect(
      page.getByRole("button", {
        name: "Lanjutkan dengan Google",
        exact: true,
      }),
    ).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(await page.evaluate(() => window.__googleNonces.length)).toBe(
    originalNonceCount,
  );
});
