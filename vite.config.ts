import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  server: {
    port: 5178
  },
  build: {
    target: "es2022"
  },
  optimizeDeps: {
    exclude: ["pdfjs-dist"]
  },
  plugins: [
    tsconfigPaths(),
    tanstackRouter({
      target: "react",
      routesDirectory: "src/routes",
      generatedRouteTree: "src/routeTree.gen.ts",
      autoCodeSplitting: true
    }),
    viteReact()
  ]
});
