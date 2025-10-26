import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";

export default defineConfig({
  plugins: [vue()],
  publicDir: false,
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, "src/sidepanel/sidepanel.js"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name]-[hash].js",
        assetFileNames: (assetInfo) => {
          if (assetInfo.names && assetInfo.names[0]?.endsWith(".css")) {
            return "[name].[ext]";
          }
          return "assets/[name]-[hash].[ext]";
        },
        format: "es",
      },
    },
  },
});
