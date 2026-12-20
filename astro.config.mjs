// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { dialkit } from "dialkit/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://olkre.com",
  integrations: [react()],
  vite: { plugins: [tailwindcss(), dialkit()] },
  build: {
    // Match original static URLs: /cv.html not /cv/
    format: "file",
  },
});
