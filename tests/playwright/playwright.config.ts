import { defineConfig } from '@playwright/test';
import { env } from 'node:process';

export default defineConfig({
  testDir: './api-tests',
  fullyParallel: true,
  reporter: 'list',

  use: {
    baseURL: env.BASE_URL || 'http://127.0.0.1:8080',
  },
});