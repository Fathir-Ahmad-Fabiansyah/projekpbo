import { defineConfig, loadEnv } from "vite";

// Jalur browser sama seperti deployment: /api diteruskan ke backend Java.
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (command === "build" && env.VITE_API_URL) {
    throw new Error(
      "Hapus VITE_API_URL saat build; browser harus memakai /api pada domain yang sama.",
    );
  }
  return {
    server: {
      // Artefak laporan browser dapat ditulis saat tes berjalan; jangan reload halaman uji.
      watch: {
        ignored: ["**/playwright-report/**", "**/test-results/**"],
      },
      headers: { "Cross-Origin-Opener-Policy": "same-origin-allow-popups" },
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8081",
          changeOrigin: false,
        },
      },
    },
  };
});
