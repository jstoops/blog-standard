export const SITE_URL = 'http://localhost:3105';
export const AI_PORT = 3106;
export const AUTH0_PORT = 3107;
// Made up, and only used by the browser tests.
export const AUTH0_SECRET = 'only-for-the-browser-test-0123456789abcdef';
export const AUTH0_CLIENT_ID = 'not-a-real-id';
export const AUTH0_CLIENT_SECRET = 'not-a-real-secret';
// Who the stand-in for Auth0 signs in. They never buy tokens, so the database has no record of them.
export const NEW_USER = {
  sub: 'auth0|browser-test-new-user',
  name: 'New User',
  email: 'new-user@example.com',
  picture: 'https://s.gravatar.com/avatar/1',
};
