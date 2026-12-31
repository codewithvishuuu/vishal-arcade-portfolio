import { existsSync, readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import seoPlugin from "./seo-plugin.js";

const frontendDir = fileURLToPath(new URL(".", import.meta.url));
const rootDir = fileURLToPath(new URL("../", import.meta.url));

// Banner assets are optional: detect them at build/start so missing files never 404.
const bannerFile = (names) => names.find(name => existsSync(new URL(`./public/banner/${name}`, import.meta.url)));
const bannerImage = bannerFile(["windmill.webp", "windmill.jpg"]);
const bannerVideo = bannerFile(["windmill.mp4", "windmill.webm"]);

const SERVER_ENV = [
  "TINYROBOT_API_KEY", "TINYROBOT_API_URL",
  "GITHUB_TOKEN", "GITHUB_USERNAME",
  "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL", "KV_REST_API_TOKEN",
];

function productionHeaders() {
  try {
    const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
    const block = config.headers?.find(entry => entry.source === "/(.*)");
    return Object.fromEntries((block?.headers || []).map(({ key, value }) => [key, value]));
  } catch {
    return {};
  }
}

async function mountApi(server, route, file) {
  const { default: handler } = await import(new URL(`../backend/api/${file}`, import.meta.url).href);
  server.middlewares.use(route, handler);
}

export default defineConfig(({ mode }) => {
  // API middleware runs in Node; Vite exposes only VITE_-prefixed values to the browser.
  const serverEnv = loadEnv(mode, rootDir, "");
  for (const key of SERVER_ENV) {
    if (!process.env[key] && serverEnv[key]) process.env[key] = serverEnv[key];
  }
  return {
    root: frontendDir,
    envDir: rootDir,
    publicDir: "public",
    define: {
      __WINDMILL_IMAGE__: JSON.stringify(bannerImage ? `/banner/${bannerImage}` : "/banner/windmill.jpg"),
      __WINDMILL_VIDEO__: JSON.stringify(bannerVideo ? `/banner/${bannerVideo}` : null),
    },
    build: { outDir: "../dist", emptyOutDir: true },
    // Mirror the production headers from vercel.json for realistic local preview checks.
    preview: { headers: productionHeaders() },
    plugins: [react(), seoPlugin(serverEnv), {
      name: "portfolio-api",
      configureServer: async server => {
        await mountApi(server, "/api/github", "github.js");
        await mountApi(server, "/api/visitors", "visitors.js");
        await mountApi(server, "/api/contact", "contact.js");
        await mountApi(server, "/api/music", "music.js");
      },
      configurePreviewServer: async server => {
        await mountApi(server, "/api/github", "github.js");
        await mountApi(server, "/api/visitors", "visitors.js");
        await mountApi(server, "/api/music", "music.js");
      },
    }],
  };
});
