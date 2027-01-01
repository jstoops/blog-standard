// Stands in for Auth0: signs in a made-up user at once, without a password, and signs out. It checks
// what the site sends as Auth0 would, so that a mistake there fails the test.
import { createHash, createSign, generateKeyPairSync, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const { PORT, CLIENT_ID, CLIENT_SECRET, SITE_URL, USER } = process.env;
const issuer = `http://127.0.0.1:${PORT}/`;
const callbackPath = process.env.CALLBACK_PATH;

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' };
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const signToken = (claims) => {
  const content = `${encode({ alg: 'RS256', kid: 'test', typ: 'JWT' })}.${encode(claims)}`;
  const signature = createSign('RSA-SHA256').update(content).sign(privateKey, 'base64url');
  return `${content}.${signature}`;
};

const logins = new Map();

const routes = {
  'GET /.well-known/openid-configuration': () => ({
    issuer,
    authorization_endpoint: `${issuer}authorize`,
    token_endpoint: `${issuer}oauth/token`,
    jwks_uri: `${issuer}.well-known/jwks.json`,
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    code_challenge_methods_supported: ['S256'],
  }),

  'GET /.well-known/jwks.json': () => ({ keys: [jwk] }),

  'GET /authorize': (query) => {
    if (query.get('client_id') !== CLIENT_ID) return 'Unknown application';
    if (query.get('redirect_uri') !== SITE_URL + callbackPath) return 'Callback URL mismatch';
    if (query.get('code_challenge_method') !== 'S256') return 'PKCE is missing';
    const code = randomUUID();
    logins.set(code, {
      nonce: query.get('nonce'),
      challenge: query.get('code_challenge'),
    });
    const back = new URL(query.get('redirect_uri'));
    back.searchParams.set('code', code);
    back.searchParams.set('state', query.get('state'));
    return back;
  },

  'POST /oauth/token': (_, body, authorization) => {
    const basic = Buffer.from(authorization?.split(' ')[1] ?? '', 'base64').toString();
    const secret = body.get('client_secret') ?? decodeURIComponent(basic.split(':')[1] ?? '');
    const login = logins.get(body.get('code'));
    logins.delete(body.get('code'));
    const challenge = createHash('sha256')
      .update(body.get('code_verifier') ?? '')
      .digest('base64url');
    if (secret !== CLIENT_SECRET || !login || login.challenge !== challenge) return 'Refused';
    const now = Math.floor(Date.now() / 1000);
    return {
      access_token: 'made-up',
      token_type: 'Bearer',
      expires_in: 3600,
      id_token: signToken({
        ...JSON.parse(USER),
        iss: issuer,
        aud: CLIENT_ID,
        iat: now,
        exp: now + 3600,
        nonce: login.nonce,
        sid: 'made-up',
      }),
    };
  },

  'GET /v2/logout': (query) =>
    query.get('client_id') === CLIENT_ID && query.get('returnTo') === SITE_URL
      ? new URL(SITE_URL)
      : 'Logout URL mismatch',
};

createServer(async (req, res) => {
  const url = new URL(req.url, issuer);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const answer = routes[`${req.method} ${url.pathname}`]?.(
    url.searchParams,
    new URLSearchParams(Buffer.concat(chunks).toString()),
    req.headers.authorization
  );
  if (answer instanceof URL) {
    res.writeHead(302, { location: answer.href }).end();
  } else if (typeof answer === 'object') {
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(answer));
  } else {
    res.writeHead(answer ? 400 : 404).end(answer);
  }
}).listen(Number(PORT), '127.0.0.1');
