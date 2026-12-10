import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Skills live outside this folder (../../skills). dedupe makes their imports of react and
// motion resolve to this playground's node_modules; fs.allow lets the dev server read them.
export default defineConfig({
  plugins: [react()],
  resolve: { dedupe: ["react", "react-dom", "motion"] },
  server: { fs: { allow: ["../.."] } },
});
