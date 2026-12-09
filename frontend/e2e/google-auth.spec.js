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
        return route.fulfill({ status: 204 });
      }
      user = {
        id: 1,
        nama: "Pengguna Google",
        email: "contoh@example.test",
        peran: "PENGGUNA",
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
        renderButton(element) { const button = document.createElement('button'); button.textContent = 'Lanjutkan dengan Google'; button.onclick = () => window.__googleOptions.callback({credential:'credential-provider-uji'}); element.appendChild(button); }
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
