
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './api-tests',
  fullyParallel: true,
  reporter: 'list',

  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8080',
  },
});
