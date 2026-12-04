// @ts-check
import { defineConfig } from "astro/config";

// Static output for Vercel. Pages build to /path/index.html, served at /path as today.
// Canonical URLs carry no trailing slash.
export default defineConfig({
  site: "https://www.intellible.io",
  output: "static",
  trailingSlash: "ignore",
  build: { format: "directory", inlineStylesheets: "auto" },
  compressHTML: true,
});
