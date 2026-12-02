// IMPORTANT (Macaly agent): Do not change or remove anything in this file unless you 100% understand it.
// This config wires up Macaly-specific behavior (Visual Edits tagger, allowed hosts, dev build, prerender).
// Modifying it without full understanding can break Macaly app functionality for the user.

import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import errorOverlay from "@visulima/vite-overlay"
import { macalyTagger } from '@macaly/static-tagger'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { NitroModule } from 'nitro/types'

// Vercel only: immutable caching for /assets/* files that exist, no-store for
// /assets/* requests that fall through to SSR. Nitro's default puts the
// immutable header in front of the filesystem check, so a missing asset
// (e.g. a stylesheet requested mid-deploy) gets cached for a year.
// Upstream nitrojs/nitro#4474 (in 3.0.260903-beta) only covers non-fallthrough
// publicAssets, not Vite client assets; drop this once Nitro fixes those too.
const vercelAssetCache: NitroModule = {
  name: 'macaly-vercel-asset-cache',
  setup(nitro) {
    if (!nitro.options.preset.startsWith('vercel')) return
    // A cache-control here stops Nitro injecting its immutable rule; this one
    // only reaches the SSR function, i.e. requests with no matching file.
    nitro.options.routeRules['/assets/**'] = {
      ...nitro.options.routeRules['/assets/**'],
      headers: { 'cache-control': 'no-store' },
    }
    nitro.hooks.hook('compiled', async () => {
      const file = join(nitro.options.output.dir, 'config.json')
      const config = JSON.parse(await readFile(file, 'utf8'))
      // Drop the pre-filesystem copy of the rule above; it would hit files too.
      // Match on the header, not `src`: Nitro's route regex format changes
      // between releases ('/assets/(.*)' in beta, '^\/assets(?:...)' in rc).
      config.routes = config.routes.filter(
        (r: any) =>
          !(
            r.src?.includes('assets') &&
            r.headers?.['cache-control'] === 'no-store' &&
            !r.dest &&
            !r.handle
          ),
      )
      if (!config.routes.some((r: any) => r.handle === 'hit')) config.routes.push({ handle: 'hit' })
      config.routes.splice(config.routes.findIndex((r: any) => r.handle === 'hit') + 1, 0, {
        src: '^/assets/(.*)$',
        headers: { 'cache-control': 'public, max-age=31536000, immutable' },
        continue: true,
        important: true,
      })
      await writeFile(file, JSON.stringify(config, null, 2))
    })
  },
}

const config = defineConfig({
  // Resolves the `@/*` -> `./src/*` alias from tsconfig.json. Native to Vite 8;
  // replaces the vite-tsconfig-paths plugin. Required — the dev server does NOT
  // read tsconfig paths without it.
  resolve: { tsconfigPaths: true },
  server: {
    allowedHosts: ['.macaly.dev', '.macaly.app', '.macaly-app.com', '.macaly-user-data.dev', '.e2b.app', '.e2b-juliett.dev'],
  },
  build: {
    rolldownOptions: {
      checks: {
        // Silences [MODULE_LEVEL_DIRECTIVE] warnings about "use client" in
        // @tanstack/react-router. Those directives are React Server Components
        // markers; this app does not build with RSC.
        moduleLevelDirective: false,
      },
    },
    ...(process.env.DEV_BUILD && {
      target: 'esnext',
      minify: false,
      cssMinify: false,
      sourcemap: false,
      reportCompressedSize: false,
      modulePreload: {
        polyfill: false,
      },
    }),
  },
  plugins: [
    devtools({ injectSource: { enabled: false } }),
    // Macaly Tagger is crucial for proper functionality of Visual Edits in Macaly
    !!process.env.DEV_BUILD && macalyTagger({
      ignorePackages: [
        '@react-three/fiber',
        '@react-three/drei',
        '@react-three/postprocessing',
      ],
    }),
    errorOverlay({
      forwardConsole: true,
      forwardedConsoleMethods: ["error", "warn"],
    }),
    tailwindcss(),
    tanstackStart({
      prerender: {
        // Keep prerender enabled for DEV_BUILD (preview) otherwise preview will not work!
        enabled: !!process.env.DEV_BUILD || !!process.env.STATIC_BUILD,
        autoSubfolderIndex: true,
        autoStaticPathsDiscovery: true,
        crawlLinks: false,
        failOnError: true,
      },
    }),
    // IMPORTANT: Do not remove nitro() — required for production build. Do NOT create nitro.config.ts; it breaks both production and preview builds.
    nitro({ modules: [vercelAssetCache] }),
    viteReact(),
  ],
})

export default config
