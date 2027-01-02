import { Auth0Client } from '@auth0/nextjs-auth0/server';

const domain = process.env.AUTH0_DOMAIN;

export const auth0 = new Auth0Client({
  domain,
  // Only what the site uses. The default also asks for a token that lasts after the session
  authorizationParameters: { scope: 'openid profile email' },
  enableAccessTokenEndpoint: false,
  noContentProfileResponseWhenUnauthenticated: true,
  logoutStrategy: 'v2',
  // Sign in again after 7 days, or after one day without a visit
  session: {
    absoluteDuration: 7 * 24 * 60 * 60,
    inactivityDuration: 24 * 60 * 60,
  },
  // For the browser tests: their stand-in for Auth0 runs on the same computer, without https
  allowInsecureRequests: !!domain?.startsWith('http://localhost:'),
});
