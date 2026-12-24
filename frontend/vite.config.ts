import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.VITE_DEV_PROXY_TARGET || "http://localhost:4000",
        changeOrigin: false,
        ws: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 50,
            },
            {
              name: "vendor-router",
              test: /[\\/]node_modules[\\/](react-router|react-router-dom)[\\/]/,
              priority: 45,
            },
            {
              name: "vendor-motion",
              test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 40,
            },
            {
              name: "vendor-auth",
              test: /[\\/]node_modules[\\/](better-auth|@better-auth)[\\/]/,
              priority: 35,
            },
            {
              name: "vendor-avatars",
              test: /[\\/]node_modules[\\/]@winkfold[\\/]/,
              maxSize: 250_000,
              priority: 30,
            },
            {
              name: "vendor-query",
              test: /[\\/]node_modules[\\/]@tanstack[\\/]/,
              priority: 25,
            },
            {
              name: "vendor-ui",
              test: /[\\/]node_modules[\\/](@base-ui|sonner|class-variance-authority|clsx|tailwind-merge)[\\/]/,
              priority: 20,
            },
            {
              name: "vendor-forms",
              test: /[\\/]node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/,
              priority: 15,
            },
            {
              name: "vendor-icons",
              test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
