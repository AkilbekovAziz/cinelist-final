import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In "npm run dev" Vite forwards /api/* to Django, just like nginx does in Docker.
// The browser then talks to one origin only, so there are no CORS problems.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": process.env.VITE_PROXY_TARGET || "http://localhost:8000",
    },
  },
});
