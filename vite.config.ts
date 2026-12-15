import { defineConfig } from "vite";

export default defineConfig({
  server: {
    // Cargo writes locked Windows executables here. Only Tauri should watch Rust.
    watch: { ignored: ["**/src-tauri/**"] },
  },
});
