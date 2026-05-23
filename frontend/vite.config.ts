import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// SINGLE-ORIGIN setup. The frontend always talks to the API at the SAME origin
// under /api — no CORS, no separate API URL to configure:
//   • dev:  Vite serves the app on :5173 and PROXIES /api → the backend on :3001
//           (set BACKEND_PORT to change). The browser only ever sees :5173.
//   • prod: `npm run build` emits frontend/dist, and the backend serves those
//           static files AND /api from ONE port. The browser only sees that port.
const BACKEND_PORT = process.env.BACKEND_PORT ?? "3001";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": {
        target: `http://localhost:${BACKEND_PORT}`,
        changeOrigin: true,
      },
    },
  },
});
