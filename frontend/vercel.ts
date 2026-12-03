// URL ini bukan rahasia. Kredensial database hanya disimpan di Render.
const configured = process.env.FOUNDLY_BACKEND_ORIGIN;
if (!configured) {
  throw new Error(
    "Isi FOUNDLY_BACKEND_ORIGIN dengan origin HTTPS backend Render.",
  );
}
const backend = new URL(configured);
if (
  backend.protocol !== "https:" ||
  !backend.hostname.endsWith(".onrender.com") ||
  backend.username ||
  backend.password ||
  backend.port ||
  backend.pathname !== "/" ||
  backend.search ||
  backend.hash
) {
  throw new Error(
    "FOUNDLY_BACKEND_ORIGIN harus https://nama-layanan.onrender.com tanpa path atau kredensial.",
  );
}
if (process.env.VITE_API_URL) {
  throw new Error(
    "Hapus VITE_API_URL di Vercel; browser harus memakai /api pada domain yang sama.",
  );
}

export const config = {
  framework: "vite",
  installCommand: "npm ci",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: `${backend.origin}/api/:path*` },
  ],
  headers: [
    {
      source: "/api/:path*",
      headers: [{ key: "Cache-Control", value: "private, no-store" }],
    },
  ],
};
