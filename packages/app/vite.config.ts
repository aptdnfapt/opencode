import { defineConfig } from "vite"
import desktopPlugin from "./vite"

export default defineConfig(({ command }) => ({
  plugins: [desktopPlugin] as any,
  define: {
    "import.meta.env.DEV": JSON.stringify(command === "serve"),
    "import.meta.env.PROD": JSON.stringify(command !== "serve"),
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: 3000,
  },
  build: {
    target: "esnext",
    // sourcemap: true,
  },
}))
