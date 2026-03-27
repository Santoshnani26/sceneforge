// frontend/vite.config.js
import { defineConfig } from "vite";
import react            from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy /api/* and /outputs/* to the Python FastAPI backend
      "/api":     "http://localhost:8000",
      "/outputs": "http://localhost:8000",
    },
  },
});
