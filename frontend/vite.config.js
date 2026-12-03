import { defineConfig } from "vite";

// Jalur browser sama seperti deployment: /api diteruskan ke backend Java.
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8081",
        changeOrigin: false,
      },
    },
  },
});
