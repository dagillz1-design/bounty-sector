import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "portraits-a",
              test: /portraits\/(tusken|jawa|rodian|droid|scout)\.webp/,
            },
            {
              name: "portraits-b",
              test: /portraits\/(death|elite|guard|hunter|hunter-elite|pyke|scout-elite)\.webp/,
              priority: -1,
            },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: false,
      workbox: {
        importScripts: ["/codex-update.js"],
        globPatterns: ["**/*.{html,css,js,woff2,svg,webp,mp3}"],
      },
    }),
  ],
});
