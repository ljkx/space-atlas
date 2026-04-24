import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (
              id.includes("/node_modules/react/") ||
              id.includes("/node_modules/react-dom/") ||
              id.includes("/node_modules/scheduler/")
            ) {
              return "react-vendor";
            }

            if (id.includes("@react-three/fiber")) {
              return "three-fiber";
            }

            if (id.includes("@react-three/drei") || id.includes("/three/examples/")) {
              return "three-helpers";
            }

            if (id.includes("/node_modules/three/")) {
              return "three-core";
            }

            if (id.includes("astronomy-engine")) {
              return "astronomy-vendor";
            }
          }

          if (id.includes("/src/components/ObjectScene")) {
            return "object-scene";
          }

          if (id.includes("/src/components/GalaxyScene")) {
            return "galaxy-scene";
          }

          if (id.includes("/src/data/catalog")) {
            return "catalog-data";
          }

          return undefined;
        },
      },
    },
  },
});
