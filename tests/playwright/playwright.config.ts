
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './api-tests',
  fullyParallel: true,
  reporter: 'list',

  use: {
    baseURL: 'http://127.0.0.1:8080',
  },
});
