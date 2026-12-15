import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, createApiClient } from "./client.js";
const response = (status, data) =>
  new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

test("foto multipart mempertahankan boundary browser, cookie dan CSRF", async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: "",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return url.endsWith("/csrf")
        ? response(200, { headerName: "X-CSRF-TOKEN", token: "foto-uji" })
        : response(201, { id: 1 });
    },
  });
  const body = new FormData();
  body.append("foto", new Blob(["foto-uji"], { type: "image/png" }), "tas.png");
  await client.request("/api/laporan", { method: "POST", body });
  assert.equal(calls[1].options.body, body);
  assert.equal(calls[1].options.headers["Content-Type"], undefined);
  assert.equal(calls[1].options.headers["X-CSRF-TOKEN"], "foto-uji");
  assert.equal(calls[1].options.credentials, "include");
});

test("mutasi mengambil CSRF dan mengirim cookie tanpa menyimpan kredensial", async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: "http://localhost:8081",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return url.endsWith("/csrf")
        ? response(200, { headerName: "X-CSRF-TOKEN", token: "token-uji" })
        : response(201, { id: 1 });
    },
  });
  assert.deepEqual(
    await client.request("/api/laporan", {
      method: "POST",
      body: { nama: "Buku" },
    }),
    { id: 1 },
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.headers["X-CSRF-TOKEN"], "token-uji");
  assert.equal(calls[1].options.credentials, "include");
});

test("token diperbarui setelah logout; mutasi tidak diulang otomatis", async () => {
  let csrfCalls = 0,
    mutationCalls = 0;
  const client = createApiClient({
    baseUrl: "",
    fetchImpl: async (url) => {
      if (url.endsWith("/csrf")) {
        csrfCalls++;
        return response(200, {
          headerName: "X-CSRF-TOKEN",
          token: String(csrfCalls),
        });
      }
      mutationCalls++;
      return response(204);
    },
  });
  await client.request("/api/auth/logout", { method: "POST" });
  await client.request("/api/auth/register", { method: "POST", body: {} });
  assert.equal(csrfCalls, 2);
  assert.equal(mutationCalls, 2);
});

test("403 akibat sesi berakhir dikenali dan tidak mengulang mutasi", async () => {
  let expired = 0,
    writes = 0;
  const client = createApiClient({
    baseUrl: "",
    onSessionExpired: () => expired++,
    fetchImpl: async (url) => {
      if (url.endsWith("/csrf"))
        return response(200, { headerName: "X-CSRF-TOKEN", token: "lama" });
      if (url.endsWith("/me"))
        return response(401, { detail: "Login diperlukan." });
      writes++;
      return response(403, { detail: "CSRF tidak valid." });
    },
  });
  await assert.rejects(
    client.request("/api/klaim", { method: "POST", body: {} }),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.equal(expired, 1);
  assert.equal(writes, 1);
});

test("alasan penolakan backend dan error jaringan diteruskan ke tampilan", async () => {
  const client = createApiClient({
    baseUrl: "",
    fetchImpl: async () =>
      response(409, { detail: "Barang sudah diserahkan." }),
  });
  await assert.rejects(
    client.request("/api/klaim/1"),
    /Barang sudah diserahkan/,
  );
  const offline = createApiClient({
    baseUrl: "",
    fetchImpl: async () => {
      throw new TypeError("offline");
    },
  });
  await assert.rejects(
    offline.request("/api/laporan"),
    (error) => error.status === 0 && error.message.includes("menghubungi"),
  );
});

test("Google login memperbarui CSRF dan 401 Google tidak mengakhiri sesi lewat event", async () => {
  let tokens = 0,
    expired = 0;
  const client = createApiClient({
    baseUrl: "",
    onSessionExpired: () => expired++,
    fetchImpl: async (url) => {
      if (url.endsWith("/csrf"))
        return response(200, {
          headerName: "X-CSRF-TOKEN",
          token: String(++tokens),
        });
      return response(200, { id: 1 });
    },
  });
  await client.request("/api/auth/google/login", {
    method: "POST",
    body: { credential: "test" },
  });
  await client.request("/api/laporan", { method: "POST", body: {} });
  assert.equal(tokens, 2);
  const invalid = createApiClient({
    baseUrl: "",
    onSessionExpired: () => expired++,
    fetchImpl: async (url) =>
      url.endsWith("/csrf")
        ? response(200, { headerName: "X-CSRF-TOKEN", token: "t" })
        : response(401, { detail: "Token Google ditolak." }),
  });
  await assert.rejects(
    invalid.request("/api/auth/google/login", {
      method: "POST",
      body: { credential: "invalid" },
    }),
    (error) => error.status === 401,
  );
  assert.equal(expired, 0);
});

test("penolakan origin login tidak dianggap sesi berakhir", async () => {
  let expired = 0,
    meCalls = 0,
    writes = 0;
  const client = createApiClient({
    baseUrl: "",
    onSessionExpired: () => expired++,
    fetchImpl: async (url) => {
      if (url.endsWith("/csrf"))
        return response(200, { headerName: "X-CSRF-TOKEN", token: "csrf-uji" });
      if (url.endsWith("/me")) {
        meCalls++;
        return response(401, { detail: "Login diperlukan." });
      }
      writes++;
      return new Response("Invalid CORS request", {
        status: 403,
        headers: { "Content-Type": "text/plain" },
      });
    },
  });
  await assert.rejects(
    client.request("/api/auth/google/login", {
      method: "POST",
      body: { credential: "dummy" },
    }),
    (error) =>
      error.status === 403 &&
      error.message.includes("Alamat web ini belum diizinkan"),
  );
  assert.equal(expired, 0);
  assert.equal(meCalls, 0);
  assert.equal(writes, 1);
});

test("403 autentikasi mempertahankan alasan backend dan memperbarui CSRF tanpa retry", async () => {
  for (const path of [
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/google/login",
  ]) {
    let expired = 0,
      tokenCalls = 0,
      writes = 0;
    const client = createApiClient({
      baseUrl: "",
      onSessionExpired: () => expired++,
      fetchImpl: async (url) => {
        if (url.endsWith("/csrf"))
          return response(200, {
            headerName: "X-CSRF-TOKEN",
            token: String(++tokenCalls),
          });
        writes++;
        return response(403, { detail: "Akun tidak aktif." });
      },
    });
    await assert.rejects(
      client.request(path, { method: "POST", body: {} }),
      (error) => error.status === 403 && error.message === "Akun tidak aktif.",
    );
    await assert.rejects(
      client.request(path, { method: "POST", body: {} }),
      (error) => error.status === 403,
    );
    assert.equal(expired, 0);
    assert.equal(tokenCalls, 2);
    assert.equal(writes, 2);
  }
});
