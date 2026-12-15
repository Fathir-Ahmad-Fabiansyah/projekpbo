export class ApiError extends Error {
  constructor(status, detail, errors = []) {
    super(detail);
    this.status = status;
    this.errors = errors;
  }
}

/** Cookie HttpOnly dikelola browser; token CSRF hanya disimpan di memory. */
export function createApiClient({
  baseUrl,
  fetchImpl = globalThis.fetch,
  onSessionExpired = () => {},
}) {
  let csrf;
  async function decode(response) {
    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new ApiError(
        response.status,
        data.detail || "Permintaan gagal. Silakan coba lagi.",
        data.errors || [],
      );
    return data;
  }
  async function request(path, { method = "GET", body, signal } = {}) {
    try {
      const headers = { Accept: "application/json" };
      const multipart = body instanceof FormData;
      if (body !== undefined && !multipart)
        headers["Content-Type"] = "application/json";
      if (!["GET", "HEAD"].includes(method)) {
        if (!csrf)
          csrf = await decode(
            await fetchImpl(`${baseUrl}/api/auth/csrf`, {
              credentials: "include",
              signal,
            }),
          );
        headers[csrf.headerName] = csrf.token;
      }
      const response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        credentials: "include",
        headers,
        signal,
        ...(body !== undefined
          ? { body: multipart ? body : JSON.stringify(body) }
          : {}),
      });
      if (
        response.status === 401 &&
        !["/api/auth/login", "/api/auth/google/login", "/api/auth/me"].includes(
          path,
        )
      )
        onSessionExpired();
      if (response.status === 403) {
        csrf = undefined;
        const detail = await response.clone().text();
        if (detail.trim() === "Invalid CORS request") {
          throw new ApiError(
            403,
            "Alamat web ini belum diizinkan mengakses Foundly. Hubungi pengelola.",
          );
        }
        // Gagal autentikasi awal bukan sesi login yang kedaluwarsa.
        // Pertahankan pesan backend, termasuk penolakan akun nonaktif.
        if (
          [
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/google/login",
          ].includes(path)
        ) {
          return await decode(response);
        }
        // CSRF sesi lama dapat menghasilkan 403 sebelum autentikasi menghasilkan 401.
        const session = await fetchImpl(`${baseUrl}/api/auth/me`, {
          credentials: "include",
          signal,
        });
        if (session.status === 401) {
          onSessionExpired();
          throw new ApiError(401, "Sesi berakhir. Silakan masuk kembali.");
        }
      }
      const result = await decode(response);
      if (
        [
          "/api/auth/login",
          "/api/auth/google/login",
          "/api/auth/logout",
        ].includes(path)
      )
        csrf = undefined;
      return result;
    } catch (error) {
      if (error.name === "AbortError" || error instanceof ApiError) throw error;
      throw new ApiError(
        0,
        "Tidak dapat menghubungi Foundly. Periksa koneksi lalu coba kembali.",
      );
    }
  }
  return { request };
}
