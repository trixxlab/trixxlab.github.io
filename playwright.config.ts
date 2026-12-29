import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 24000,
  use: {
    baseURL: 'http://127.0.0.1:4297',
    channel: process.platform === 'win32' ? 'chrome' : undefined,
    locale: 'en-US',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4297 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4297/',
  },
  projects: [
    { name: 'bureau', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true } },
  ],
})
