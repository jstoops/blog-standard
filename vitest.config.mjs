import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    env: {
      OPENAI_API_KEY: 'test',
      STRIPE_SECRET_KEY: 'sk_test_none',
      STRIPE_WEBHOOK_SECRET: 'whsec_test',
      STRIPE_PRODUCT_PRICE_ID: 'price_tokens',
    },
  },
});
