'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// aternos.js — Controla o servidor Aternos (ligar / desligar / reiniciar)
//
// API não-oficial, mesmo fluxo do python-aternos (DarkCat09):
//   GET  https://aternos.org/go/                  → AJAX_TOKEN + cookies CF
//   POST https://aternos.org/ajax/account/login   → cookie ATERNOS_SESSION
//   GET  https://aternos.org/servers/             → IDs dos servidores
//   GET  https://aternos.org/server               → lastStatus (status atual)
//   GET  https://aternos.org/ajax/server/start|stop|restart|confirm|accept-eula
//
// Se o login por senha for bloqueado pelo Cloudflare (comum em IP de
// datacenter), coloque o cookie ATERNOS_SESSION no .env — ele é usado
// direto, sem precisar de senha.
// ─────────────────────────────────────────────────────────────────────────────

const crypto = require('crypto');
const vm = require('vm');
const cloudscraper = require('cloudscraper');
const config = require('./config');

const BASE = process.env.ATERNOS_BASE_URL || 'https://aternos.org';
const AJAX = `${BASE}/ajax`;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const SEC_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

class AternosError extends Error {}

const state = {
  token: '',
  sec: '',
  jar: cloudscraper.jar(),
  serverId: config.aternos.serverId,
  lastStatus: null,
  lastError: null,
  lastCheck: 0,
};

// ── helpers ──────────────────────────────────────────────────────────────────

function md5(s) {
  return crypto.createHash('md5').update(String(s)).digest('hex');
}

function randPart() {
  let out = '';
  for (let i = 0; i < 11; i++) out += SEC_ALPHABET[Math.floor(Math.random() * SEC_ALPHABET.length)];
  return out + '00000';
}

function generateSec() {
  const key = randPart();
  const value = randPart();
  state.sec = `${key}:${value}`;
  state.jar.setCookie(`ATERNOS_SEC_${key}=${value}`, BASE);
}

function getSessionCookie() {
  const cookies = state.jar.getCookies(BASE);
  const c = cookies.find(x => x.key === 'ATERNOS_SESSION');
  return c ? c.value : '';
}

function hasToken() {
  return typeof state.token === 'string' && state.token.length > 0;
}

function request(method, url, { params = {}, data = null, headers = {}, cookies = {}, timeout = 20000 } = {}) {
  const jar = cloudscraper.jar();
  for (const [k, v] of Object.entries(cookies)) {
    if (v !== undefined && v !== null && v !== '') jar.setCookie(`${k}=${v}`, BASE);
  }
  // copia os cookies da sessão (ATERNOS_SESSION, ATERNOS_SEC_*, ...)
  for (const c of state.jar.getCookies(BASE)) {
    jar.setCookie(`${c.key}=${c.value}`, BASE);
  }

  const options = {
    url,
    method,
    jar,
    timeout,
    headers: { 'User-Agent': UA, ...headers },
  };
  if (method === 'POST' && data) {
    options.form = data;
    options.qs = params;
  } else {
    options.qs = { ...params, ...(data || {}) };
  }

  return new Promise((resolve, reject) => {
    cloudscraper(options, (err, resp, body) => {
      if (err) return reject(err);
      // sincroniza cookies (ex.: ATERNOS_SESSION) de volta pro jar da sessão
      for (const c of jar.getCookies(BASE)) {
        state.jar.setCookie(`${c.key}=${c.value}`, BASE);
      }
      resolve({ resp, body });
    });
  });
}

function extractFuncs(html, needle) {
  const out = [];
  let idx = 0;
  for (;;) {
    const s = html.indexOf(needle, idx);
    if (s === -1) break;
    const e = html.indexOf(')();', s);
    if (e === -1) break;
    out.push(html.slice(s, e + 4));
    idx = e + 4;
  }
  return out;
}

function getToken() {
  return request('GET', `${BASE}/go/`, { timeout: 30000 })
    .then(({ body }) => {
      const html = String(body);
      const arrow = extractFuncs(html, '(() =>');
      let func = arrow[1] || arrow[0];
      if (!func) {
        const py = extractFuncs(html, '(()');
        func = py[1] || py[0];
      }
      if (!func) throw new AternosError('Não consegui extrair o token do Aternos (página mudou?)');
      let token = '';
      try {
        const ctx = { console, window: {} };
        vm.createContext(ctx);
        vm.runInContext(func, ctx);
        const expr = 'typeof AJAX_TOKEN !== "undefined" ? AJAX_TOKEN : ' +
          '(typeof window !== "undefined" && window.AJAX_TOKEN) || ' +
          '(typeof this !== "undefined" && this.AJAX_TOKEN) || ""';
        token = vm.runInContext(expr, ctx);
      } catch (_) { /* fallback abaixo */ }
      if (typeof token !== 'string' || !token.length) {
        // fallback: extrai direto do HTML, sem executar JS
        const m = html.match(/["']?AJAX_TOKEN["']?\s*[:=]\s*["']([a-fA-F0-9]{32})["']/);
        if (m) token = m[1];
      }
      if (typeof token !== 'string' || !token.length) {
        throw new AternosError('Token do Aternos veio vazio (página mudou?)');
      }
      state.token = token;
      return token;
    });
}

function login() {
  const { user, password } = config.aternos;
  if (!user || !password) {
    throw new AternosError('ATERNOS_USER/ATERNOS_PASSWORD vazios no .env');
  }
  const seq = () => {
    if (!hasToken()) return getToken();
    return Promise.resolve();
  };
  return seq()
    .then(() => {
      generateSec();
      return request('POST', `${AJAX}/account/login`, {
        data: { username: user, password: md5(password) },
        params: { TOKEN: state.token, SEC: state.sec },
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
    })
    .then(({ body }) => {
      const text = String(body);
      if (text.includes('show2FA')) {
        throw new AternosError('Sua conta Aternos tem 2FA — use o cookie ATERNOS_SESSION no .env');
      }
      if (!getSessionCookie()) {
        throw new AternosError('Login Aternos falhou — confira usuário/senha (ou use ATERNOS_SESSION)');
      }
      return true;
    });
}

function ensureSession() {
  if (config.aternos.session) {
    state.jar.setCookie(`ATERNOS_SESSION=${config.aternos.session}`, BASE);
  }
  if (getSessionCookie()) {
    return hasToken() ? Promise.resolve(true) : getToken();
  }
  return login();
}

function serverRequest(action, extra = {}) {
  return ensureSession()
    .then(() => {
      generateSec();
      return request('GET', `${AJAX}/server/${action}`, {
        params: { TOKEN: state.token, SEC: state.sec, ...(extra.params || {}) },
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        cookies: { ATERNOS_SERVER: state.serverId },
        timeout: extra.timeout || 30000,
      });
    })
    .then(({ body }) => {
      let parsed;
      try { parsed = JSON.parse(body); } catch (_) { parsed = { success: false, error: 'resposta inválida' }; }
      if (!parsed.success) {
        const e = new AternosError(parsed.error || 'falha desconhecida');
        e.raw = parsed;
        throw e;
      }
      return parsed;
    });
}

// ── API pública ──────────────────────────────────────────────────────────────

function getServers() {
  return ensureSession()
    .then(() => request('GET', `${BASE}/servers/`, { timeout: 30000 }))
    .then(({ body }) => {
      const ids = String(body).match(/data-id="([0-9a-zA-Z]+)"/g) || [];
      return ids.map(x => x.replace(/data-id="|"/g, ''));
    });
}

function fetchStatus() {
  if (!state.serverId) {
    state.lastStatus = null;
    state.lastError = 'ATERNOS_SERVER_ID vazio no .env';
    return Promise.resolve(null);
  }
  return ensureSession()
    .then(() => request('GET', `${BASE}/server`, {
      cookies: { ATERNOS_SERVER: state.serverId },
      timeout: 30000,
    }))
    .then(({ body }) => {
      const m = String(body).match(/<script>\s*var lastStatus\s*?=\s*?(\{.+?\});?\s*<\/script>/);
      if (!m) throw new AternosError('Não achei lastStatus na página do servidor');
      const info = JSON.parse(m[1]);
      state.lastStatus = info;
      state.lastError = null;
      state.lastCheck = Date.now();
      return info;
    });
}

// status normalizado: { ok, online, code, text, players, slots, ram, countdown, error }
function getStatus() {
  if (!config.aternos.serverId) {
    return Promise.resolve({ ok: false, error: 'ATERNOS_SERVER_ID não configurado' });
  }
  return fetchStatus()
    .then((info) => {
      const code = Number(info.status);
      const text = String(info.lang || '').toLowerCase();
      const online = code === 1 || text.includes('online');
      const starting = [2, 3, 6, 10].includes(code) || text.includes('load') || text.includes('prepar') || text.includes('queue') || text.includes('start') || text.includes('confirm');
      return {
        ok: true,
        online,
        starting,
        code,
        text: info.lang || info.class || '',
        players: Number(info.players || 0),
        slots: Number(info.slots || 0),
        ram: Number(info.ram || 0),
        countdown: Number(info.countdown || -1),
        hostname: info.hostname || '',
        port: info.port || '',
      };
    })
    .catch((err) => {
      state.lastError = err.message;
      return { ok: false, error: err.message };
    });
}

function start() {
  return serverRequest('start', { params: { headstart: 0, 'access-credits': 0 } })
    .catch((err) => {
      if (String(err.message).includes('eula')) {
        return serverRequest('accept-eula').then(() =>
          serverRequest('start', { params: { headstart: 0, 'access-credits': 0 } })
        );
      }
      throw err;
    });
}

function confirm() { return serverRequest('confirm'); }
function stop()   { return serverRequest('stop'); }
function restart(){ return serverRequest('restart'); }

function waitFor(predicate, timeoutMs = 5 * 60 * 1000, intervalMs = 15000) {
  const startTime = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      getStatus().then((s) => {
        if (predicate(s)) return resolve(s);
        if (Date.now() - startTime >= timeoutMs) {
          return reject(new AternosError(`Timeout esperando o Aternos (${Math.round(timeoutMs / 60000)} min)`));
        }
        setTimeout(tick, intervalMs);
      }).catch((err) => reject(err));
    };
    tick();
  });
}

module.exports = {
  AternosError,
  getToken,
  login,
  getServers,
  fetchStatus,
  getStatus,
  start,
  stop,
  restart,
  confirm,
  waitFor,
  _state: state,
};
