// A stand-in for Google's OAuth pages, for the emulator tests and Playwright. Knows no real account.
// Run directly to serve on 127.0.0.1:9190.
import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createFakeSheets } from '@stockbox/sheets-repo/fake';

const DRIVE = 'https://www.googleapis.com/auth/drive.file';
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function createFakeGoogle() {
  const codes = new Map();
  /** refresh token → sub. Deleting an entry is what "revoked" means. */
  const grants = new Map();
  const consented = new Set();
  const sheets = createFakeSheets();
  /** Requests seen by /revoke, and a switch to make it fail. */
  const state = { revoked: [], failRevoke: false };

  /** The user pressed "Allow". Returns the code Google would send back. */
  function allow(params, email, { withoutDrive = false } = {}) {
    const sub = createHash('sha256').update(email).digest('hex').slice(0, 20);
    const first = !consented.has(sub) || params.get('prompt') === 'consent';
    const code = randomUUID();
    codes.set(code, {
      sub,
      email,
      first,
      nonce: params.get('nonce'),
      challenge: params.get('code_challenge'),
      redirectUri: params.get('redirect_uri'),
      clientId: params.get('client_id'),
      scope: withoutDrive ? 'openid email profile' : `openid email profile ${DRIVE}`,
    });
    return code;
  }

  function token(form) {
    if (form.get('client_secret') !== 'fake-client-secret')
      return [401, { error: 'invalid_client' }];
    if (form.get('grant_type') === 'refresh_token') {
      return grants.has(form.get('refresh_token'))
        ? [200, { access_token: `at-${randomUUID()}`, expires_in: 3599 }]
        : [400, { error: 'invalid_grant' }];
    }
    const c = codes.get(form.get('code'));
    codes.delete(form.get('code'));
    const challenge = createHash('sha256')
      .update(form.get('code_verifier') ?? '')
      .digest('base64url');
    if (!c || c.challenge !== challenge || c.redirectUri !== form.get('redirect_uri')) {
      return [400, { error: 'invalid_grant' }];
    }
    const claims = {
      iss: 'https://accounts.google.com',
      aud: c.clientId,
      sub: c.sub,
      email: c.email,
      email_verified: true,
      name: 'Sari Uji',
      nonce: c.nonce,
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const idToken = `e30.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`;
    const body = { access_token: `at-${randomUUID()}`, id_token: idToken, scope: c.scope };
    if (c.first) {
      body.refresh_token = `fake-refresh-${randomUUID()}`;
      grants.set(body.refresh_token, c.sub);
      consented.add(c.sub);
    }
    return [200, body];
  }

  function revoke(form) {
    if (state.failRevoke) return [503, { error: 'backend_error' }];
    const value = form.get('token');
    state.revoked.push(value);
    if (!grants.has(value)) return [400, { error: 'invalid_token' }];
    const sub = grants.get(value);
    for (const [t, s] of grants) if (s === sub) grants.delete(t);
    consented.delete(sub);
    return [200, {}];
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://fake');
    let body = '';
    for await (const chunk of req) body += chunk;
    const json = ([status, data]) =>
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));

    if (url.pathname === '/health') return json([200, { ok: true }]);
    if (url.pathname === '/token') return json(token(new URLSearchParams(body)));
    if (url.pathname === '/revoke') return json(revoke(new URLSearchParams(body)));
    if (url.pathname === '/auth') {
      const hidden = [...url.searchParams]
        .map(([k, v]) => `<input type="hidden" name="${escape(k)}" value="${escape(v)}">`)
        .join('');
      return res.writeHead(200, { 'Content-Type': 'text/html' }).end(
        `<!doctype html><title>Fake Google</title><form action="/decide">${hidden}
        <label>Email <input name="email" type="email"></label>
        <button name="decision" value="allow">Allow</button>
        <button name="decision" value="deny">Deny</button></form>`,
      );
    }
    if (url.pathname === '/decide') {
      const p = url.searchParams;
      const back = new URL(p.get('redirect_uri'));
      back.searchParams.set('state', p.get('state'));
      if (p.get('decision') === 'allow') back.searchParams.set('code', allow(p, p.get('email')));
      else back.searchParams.set('error', 'access_denied');
      return res.writeHead(302, { Location: back.toString() }).end();
    }
    const answer = sheets.handle(req.method, url.pathname, body ? JSON.parse(body) : undefined);
    if (answer?.[0] === 204) return res.writeHead(204).end();
    return json(answer ?? [404, { error: 'not_found' }]);
  });

  return { server, grants, state, sheets, allow };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createFakeGoogle().server.listen(9190, '127.0.0.1');
}
