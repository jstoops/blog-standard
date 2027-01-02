import { defineConfig, devices } from '@playwright/test';
import { requireLocalUri } from './tests/local-uri';
import {
  AI_PORT,
  AUTH0_CLIENT_ID,
  AUTH0_CLIENT_SECRET,
  AUTH0_PORT,
  AUTH0_SECRET,
  NEW_USER,
  SITE_URL,
} from './tests/e2e/settings';

const { port } = new URL(SITE_URL);

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: SITE_URL },
  webServer: [
    {
      command: 'node tests/e2e/fake-openai.mjs',
      env: { PORT: String(AI_PORT) },
      port: AI_PORT,
      reuseExistingServer: false,
    },
    {
      command: 'node tests/e2e/fake-auth0.mjs',
      env: {
        PORT: String(AUTH0_PORT),
        CLIENT_ID: AUTH0_CLIENT_ID,
        CLIENT_SECRET: AUTH0_CLIENT_SECRET,
        SITE_URL,
        CALLBACK_PATH: '/api/auth/callback',
        USER: JSON.stringify(NEW_USER),
      },
      port: AUTH0_PORT,
      reuseExistingServer: false,
    },
    {
      // The built site, so run `npm run build` first
      command: `npm start -- -p ${port}`,
      port: Number(port),
      reuseExistingServer: false,
      // Made-up values. They also replace the real ones in .env.local
      env: {
        MONGODB_URI: requireLocalUri(process.env.TEST_MONGODB_URI),
        AUTH0_SECRET,
        AUTH0_BASE_URL: SITE_URL,
        AUTH0_ISSUER_BASE_URL: `http://127.0.0.1:${AUTH0_PORT}`,
        AUTH0_CLIENT_ID,
        AUTH0_CLIENT_SECRET,
        OPENAI_API_KEY: 'not-a-real-key',
        OPENAI_BASE_URL: `http://127.0.0.1:${AI_PORT}/v1`,
        STRIPE_SECRET_KEY: 'not-a-real-key',
        STRIPE_WEBHOOK_SECRET: 'not-a-real-secret',
        STRIPE_PRODUCT_PRICE_ID: 'not-a-real-price',
        NEXT_TELEMETRY_DISABLED: '1',
      },
    },
  ],
});
