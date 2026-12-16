import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "@playwright/test";
import { publishReport } from "./photo-fixture.js";

// Membuat satu akun dan satu laporan fiktif pada deployment yang diuji.
const web = new URL(process.env.FOUNDLY_SMOKE_WEB_URL);
assert.equal(web.protocol, "https:", "Gunakan URL HTTPS frontend.");
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const context = await browser.newContext({
    baseURL: web.origin,
    // Sertifikat mandiri hanya diizinkan pada loopback untuk verifikasi lokal.
    ignoreHTTPSErrors: ["localhost", "127.0.0.1"].includes(web.hostname),
  });
  const page = await context.newPage();
  const apiOrigins = new Set();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) apiOrigins.add(url.origin);
  });
  assert.equal((await page.goto("/", { timeout: 120_000 })).status(), 200);
  async function call(path, body, withCsrf = true) {
    return page.evaluate(
      async ({ path, body, withCsrf }) => {
        const headers = {};
        if (body !== undefined && withCsrf) {
          const csrf = await (
            await fetch("/api/auth/csrf", { credentials: "include" })
          ).json();
          headers[csrf.headerName] = csrf.token;
        }
        if (body !== undefined) headers["Content-Type"] = "application/json";
        const response = await fetch(path, {
          credentials: "include",
          method: body === undefined ? "GET" : "POST",
          headers,
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        return {
          status: response.status,
          data: response.status === 204 ? null : await response.json(),
        };
      },
      { path, body, withCsrf },
    );
  }
  assert.equal((await call("/api/health")).data.status, "UP");
  assert.equal((await call("/api/auth/me")).status, 401);
  const account = {
    nama: "Uji Integrasi Cloud",
    email: `cloud-${randomUUID()}@uji.foundly.local`,
    password: `Uji-${randomUUID()}`,
  };
  assert.equal((await call("/api/auth/register", account)).status, 201);
  assert.equal(
    (
      await call("/api/auth/login", {
        email: account.email,
        password: account.password,
      })
    ).status,
    200,
  );
  const cookie = (await context.cookies(web.origin)).find(
    (value) => value.name === "FOUNDLY_SESSION",
  );
  assert.ok(cookie, "Cookie sesi harus tersimpan pada domain frontend.");
  assert.equal(cookie.domain, web.hostname);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.sameSite, "Lax");
  assert.equal((await call("/api/auth/me")).data.email, account.email);
  await page.reload();
  assert.equal((await call("/api/auth/me")).status, 200);
  assert.equal((await call("/api/laporan", {}, false)).status, 403);
  const secret = `Ciri privat uji ${randomUUID()}`;
  const report = await publishReport(
    page.request,
    `${web.origin}/api/laporan`,
    {
      jenis: "PENEMUAN",
      kategori: "ELEKTRONIK",
      namaBarang: "Headphone uji integrasi cloud",
      deskripsiPublik: "Data fiktif pengujian koneksi.",
      ciriPrivat: secret,
      kampus: "Pondok Labu",
      area: "Gedung FIK",
      detailLokasi: "Meja uji",
      waktuKejadian: "2026-11-01T09:00:00",
    },
  );
  assert.equal(report.status(), 201, await report.text());
  const { id } = await report.json();
  const detail = await call(`/api/laporan/${id}`);
  assert.equal(detail.status, 200);
  assert.equal(JSON.stringify(detail.data).includes(secret), false);
  assert.equal(
    (await call(`/api/penemu/laporan/${id}/ciri`)).data.ciri,
    secret,
  );
  assert.equal((await call("/api/auth/logout", {})).status, 204);
  assert.equal((await call("/api/auth/me")).status, 401);
  assert.deepEqual([...apiOrigins], [web.origin]);
  console.log(
    "LULUS: HTTPS, proxy satu origin, cookie Secure/HttpOnly/Lax, CSRF, login, refresh, penyimpanan laporan, privasi dan logout.",
  );
} finally {
  await browser.close();
}
