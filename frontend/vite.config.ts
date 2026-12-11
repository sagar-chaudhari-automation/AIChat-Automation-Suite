import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: Number(process.env.FRONTEND_PORT ?? 5173),
    proxy: {
      "/api": {
        target: process.env.VITE_CHAT_API_ORIGIN ?? "http://127.0.0.1:3001",
        changeOrigin: true,
      },
    },
  },
});
