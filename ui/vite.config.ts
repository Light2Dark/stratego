import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
  },
  plugins: lazyPlugins(() => [react(), tailwindcss()]),
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
});
