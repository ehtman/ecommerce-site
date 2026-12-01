/**
 * vite.config.js – settings for Vite (dev server + build) AND Vitest (tests).
 *
 * WHAT: Vite is the build tool. In development it serves our files to the browser
 *       instantly (`npm run dev`); for production it bundles them into small files in
 *       `dist/` (`npm run build`). Vitest is a test runner that reuses this same config,
 *       so tests understand JSX, imports and env variables exactly like the app does.
 * WHY ONE FILE? One source of truth: if the app can import it, the tests can too.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // JSX + Fast Refresh (edit a component, keep its state)
import tailwindcss from '@tailwindcss/vite'; // turns Tailwind classes into real CSS
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `@/…` = `src/…` (used by the shadcn/ui components in src/components/ui)
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true }, // `npm run dev` → http://localhost:5173
  preview: { port: 4173, strictPort: true }, // `npm run preview` → http://localhost:4173
  // The main bundle (React, Router, Redux, Zod…) is ~500 kB before gzip (~165 kB gzipped).
  // Admin pages are already split out with lazy(); 700 kB keeps the warning for real growth.
  build: { chunkSizeWarningLimit: 700 },

  // ----- Vitest settings (`npm test`) -----
  test: {
    // jsdom = a fake browser (document, window, localStorage) that runs inside Node.js
    environment: 'jsdom',
    // The fake browser's address: the same origin as `npm run dev`, so CORS works like in real life
    environmentOptions: { jsdom: { url: 'http://localhost:5173' } },
    // describe/it/expect/vi are available in every test file without importing them
    globals: true,
    // Runs before every test file: jest-dom matchers + the MSW mock API server
    setupFiles: ['./tests/setup.js'],
    // recharts (admin charts, branch 17) is made of hundreds of small files. Pre-bundling it
    // into ONE file makes the lazy admin pages load ~10x faster in tests, so a test never
    // times out waiting for the chart library.
    deps: { optimizer: { client: { enabled: true, include: ['recharts'] } } },
    include: ['tests/**/*.test.{js,jsx}'],
    // Fixed env values for tests, so a developer's own .env can never change the results
    env: {
      VITE_API_URL: 'http://localhost:5000/api',
      VITE_GOOGLE_CLIENT_ID: '',
      VITE_PAYMENT_CARD_ENABLED: 'false',
    },
    coverage: {
      provider: 'v8', // uses Node's built-in coverage (fast, no code rewriting)
      include: ['src/**/*.{js,jsx}'],
      // main.jsx only mounts <App/> into the real page; every piece it wires is tested on its own
      exclude: ['src/main.jsx'],
      reporter: ['text', 'html', 'lcov'],
      // The quality gate: `npm run test:coverage` FAILS if fewer lines than this are tested
      thresholds: { lines: 85 },
    },
  },
});
