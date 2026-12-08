import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { execFileSync } from "node:child_process";
import path from "path";
import { defineConfig, loadEnv, type PluginOption } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { paths } from "./src/app/paths.ts";
import { DAILY_LINK_CARD } from "./src/features/daily/linkCard.ts";

const SITE_ORIGIN = "https://www.tyrko.app";

/*
 * Dev-only click-to-source (code-inspector-plugin). Opt in with
 * VITE_CODE_INSPECTOR=1 in .env.local, then hold Option+Shift (macOS) /
 * Alt+Shift and click an element to open its source in the editor.
 *
 * Imported lazily, after the gate: loading @code-inspector/core runs
 * `git rev-parse` and pulls in several MB at module scope. Its terminal bridge
 * (an unauthenticated shell) stays off because the pnpm override in
 * pnpm-workspace.yaml removes node-pty from the dependency graph.
 */
async function codeInspector(isEnabled: boolean): Promise<PluginOption> {
  if (!isEnabled) return null;

  const { codeInspectorPlugin } = await import("code-inspector-plugin");

  return codeInspectorPlugin({
    bundler: "vite",
    /*
     * The helper server listens on all interfaces with wildcard CORS. `relative`
     * turns on its repo-root check, so a request cannot open arbitrary files.
     */
    pathType: "relative",
  });
}

/*
 * The GitHub Pages build mirrors tyrko.app. `noindex` keeps it from competing
 * with the main domain in search; deploy.yml sets VITE_ROBOTS_NOINDEX=1.
 */
function robotsNoindex(isEnabled: boolean): PluginOption {
  if (!isEnabled) return null;

  return {
    name: "robots-noindex",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { name: "robots", content: "noindex" },
        injectTo: "head-prepend",
      },
    ],
  };
}

/*
 * sitemap.xml for www.tyrko.app, one entry per public route in paths.ts
 * (private pages start with "/_", like the debug pages). History
 * routing builds only: the GitHub Pages mirror uses hash URLs, which search
 * engines don't treat as separate pages, and is noindex anyway.
 * public/robots.txt points crawlers here.
 */
function sitemap(isEnabled: boolean): PluginOption {
  if (!isEnabled) return null;

  return {
    name: "sitemap",
    apply: "build",
    generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10);
      const urls = Object.values(paths)
        .filter((route) => !route.startsWith("/_"))
        .map(
          (route) =>
            `  <url>\n    <loc>${SITE_ORIGIN}${route}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
        )
        .join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

/*
 * The /daily card's tags (0012): a summary card, X's smallest with an image,
 * whose title is the whole message.
 */
const DAILY_CARD = {
  ...DAILY_LINK_CARD,
  url: `${SITE_ORIGIN}${paths.daily}`,
  image: `${SITE_ORIGIN}${DAILY_LINK_CARD.imagePath}`,
  imageSize: String(DAILY_LINK_CARD.imageSize),
};

function escapeAttribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

/*
 * The meta or link tag picked out by its property, name or rel, e.g. the meta
 * whose property is og:url. Tags span lines after formatting.
 */
function tagPattern(key: string): string {
  return `<(?:meta|link)\\s+(?:property|name|rel)="${key}"\\s+`;
}

/*
 * Sets one attribute of a tag. Throws when the tag is missing, so an edit to
 * index.html fails the build instead of quietly shipping the large card.
 */
function setTagAttribute(
  html: string,
  key: string,
  attribute: "content" | "href",
  value: string,
): string {
  const pattern = new RegExp(`(${tagPattern(key)}${attribute}=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`index.html has no ${key} tag`);

  return html.replace(pattern, `$1${escapeAttribute(value)}$2`);
}

// Removes a whole tag and its line. Throws when the tag is missing.
function removeTag(html: string, key: string): string {
  const pattern = new RegExp(`[ \\t]*${tagPattern(key)}[^>]*\\/>\\n`);
  if (!pattern.test(html)) throw new Error(`index.html has no ${key} tag`);

  return html.replace(pattern, "");
}

/*
 * daily/index.html: the app's page with the /daily card tags. Link crawlers
 * don't run the app, so they read whatever file the URL is served from;
 * vercel.json serves this one for /daily. History routing builds only, as the
 * shared link always goes to www.tyrko.app.
 */
function dailyCardPage(isEnabled: boolean): PluginOption {
  if (!isEnabled) return null;

  return {
    name: "daily-card-page",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const page = bundle["index.html"];
      if (page?.type !== "asset" || typeof page.source !== "string")
        throw new Error("index.html is missing from the bundle");

      const tags: [string, "content" | "href", string][] = [
        ["canonical", "href", DAILY_CARD.url],
        ["og:url", "content", DAILY_CARD.url],
        ["og:title", "content", DAILY_CARD.title],
        ["og:image", "content", DAILY_CARD.image],
        ["og:image:width", "content", DAILY_CARD.imageSize],
        ["og:image:height", "content", DAILY_CARD.imageSize],
        ["og:image:alt", "content", DAILY_CARD.imageAlt],
        ["twitter:card", "content", "summary"],
        ["twitter:title", "content", DAILY_CARD.title],
        ["twitter:description", "content", DAILY_CARD.xDescription],
        ["twitter:image", "content", DAILY_CARD.image],
        ["twitter:image:alt", "content", DAILY_CARD.imageAlt],
      ];
      let html = page.source;
      for (const [key, attribute, value] of tags)
        html = setTagAttribute(html, key, attribute, value);
      /*
       * The title is the whole card. Other sites show og:description under
       * it, so it goes; X keeps its own, which its card doesn't show.
       */
      html = removeTag(html, "og:description");

      this.emitFile({
        type: "asset",
        fileName: "daily/index.html",
        source: html,
      });
    },
  };
}

/*
 * Short hash of the commit being built, so a hand-uploaded build (itch.io)
 * can be matched to `git log`. Vercel builds have no .git folder, so read its
 * env var first; GitHub Actions sets GITHUB_SHA. A local build from a working
 * tree with uncommitted changes gets "-dirty". Empty when git isn't available.
 */
function commitHash(): string {
  const fromCi = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  if (fromCi) return fromCi.slice(0, 7);

  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    const hash = git("rev-parse", "--short=7", "HEAD");
    const isDirty = git("status", "--porcelain") !== "";

    return isDirty ? `${hash}-dirty` : hash;
  } catch {
    return "";
  }
}

/*
 * UTC build stamp and commit shown in the Settings footer, e.g.
 * `Y26-11-18_2127 · accac8e`.
 */
function buildStamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const year = String(date.getUTCFullYear()).slice(2);
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const time = `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}`;
  const stamp = `Y${year}-${month}-${day}_${time}`;
  const hash = commitHash();

  return hash ? `${stamp} · ${hash}` : stamp;
}

export default defineConfig(async ({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const isCodeInspectorEnabled =
    command === "serve" &&
    ["1", "true"].includes(env.VITE_CODE_INSPECTOR?.toLowerCase());
  const historyRoutingFlag = process.env.VITE_USE_HISTORY_ROUTING ?? "1";

  return {
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(buildStamp()),
      // Vercel sets VERCEL=1 in its build environment (tyrko.app).
      "import.meta.env.VITE_IS_VERCEL_BUILD": JSON.stringify(
        process.env.VERCEL === "1",
      ),
      /*
       * "1" = history routing (default: dev, preview, Vercel). The GitHub
       * Pages workflow sets "0" for hash routing. Inlined as a literal so the
       * router choice is fixed at build time.
       */
      "import.meta.env.VITE_USE_HISTORY_ROUTING":
        JSON.stringify(historyRoutingFlag),
    },
    /*
     * Local dev/preview and Vercel use base `/` with history routing. The
     * GitHub Pages deploy serves under `/bulls-and-cows/` with hash routing;
     * the deploy workflow sets VITE_BASE_PATH and VITE_USE_HISTORY_ROUTING=0.
     */
    base: process.env.VITE_BASE_PATH ?? "/",
    cacheDir: "node_modules/.vite",
    build: {
      /*
       * Dependencies go in their own chunks so a deploy doesn't make returning
       * players download them again. The app chunk's hash changes on every
       * build (it inlines the build stamp); `react` and `vendor` keep theirs
       * until a dependency changes, so the service worker reuses its copies.
       * workbox-window stays out of `vendor`: it is loaded lazily.
       */
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 20,
              },
              {
                name: "vendor",
                test: /node_modules[\\/](?!.*workbox-window)/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    plugins: [
      await codeInspector(isCodeInspectorEnabled),
      robotsNoindex(process.env.VITE_ROBOTS_NOINDEX === "1"),
      sitemap(historyRoutingFlag === "1"),
      dailyCardPage(historyRoutingFlag === "1"),
      tailwindcss(),
      react(),
      /*
       * Offline support: Workbox precaches the build (incl. sounds) and a new
       * deploy activates silently on the next load. Relative start_url/scope
       * keep it working under both `/` and the GitHub Pages subpath.
       */
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.svg", "apple-touch-icon.png"],
        manifest: {
          name: "Tyr & Ko",
          short_name: "Tyr & Ko",
          description:
            "Free Mastermind-style code-breaking game. Crack the secret colour code from bulls and cows clues.",
          categories: ["games", "puzzle"],
          theme_color: "#0f172a",
          background_color: "#0f172a",
          display: "standalone",
          start_url: "./",
          scope: "./",
          icons: [
            {
              src: "icons/pwa-192x192.png",
              sizes: "192x192",
              type: "image/png",
            },
            {
              src: "icons/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
            },
            {
              src: "icons/pwa-512x512-maskable.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,wav,mp3}"],
          /*
           * Link-preview cards and the /daily card page are for crawlers;
           * offline, every route opens index.html.
           */
          globIgnores: [
            "social-preview.png",
            "daily-card.png",
            "daily/index.html",
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
