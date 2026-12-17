// Tiny shared-save server for the BTO model: serves public/index.html and stores layouts + uploaded models on disk. No dependencies.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000, PASS = process.env.APP_PASSWORD, DIR = process.env.DATA_DIR || path.join(__dirname, 'data'), MODELS = path.join(DIR, 'models'), FILE = path.join(DIR, 'data.json');
if (!PASS) { console.error('Set APP_PASSWORD (the shared password) before starting.'); process.exit(1); }
fs.mkdirSync(MODELS, {recursive: true});
let db = {}; try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
let wt = 0; const persist = () => { clearTimeout(wt); wt = setTimeout(() => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); }, 400); };
const authed = req => { const m = /^Basic (.+)$/.exec(req.headers.authorization || ''); if (!m) return false; const p = Buffer.from(m[1], 'base64').toString().split(':').slice(1).join(':'); return p === PASS; };
const read = (req, max) => new Promise((ok, bad) => { const a = []; let n = 0; req.on('data', c => { n += c.length; if (n > max) { bad(new Error('too big')); req.destroy(); } else a.push(c); }); req.on('end', () => ok(Buffer.concat(a))); req.on('error', bad); });
const send = (res, code, obj, type = 'application/json') => { res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store'}); res.end(Buffer.isBuffer(obj) || typeof obj === 'string' ? obj : JSON.stringify(obj)); };
http.createServer(async (req, res) => {
  try {
    if (!authed(req)) { res.writeHead(401, {'WWW-Authenticate': 'Basic realm="BTO model"'}); return res.end('Password needed'); }
    const u = new URL(req.url, 'http://x'), p = u.pathname;
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', 'index.html')), 'text/html; charset=utf-8');
    if (p === '/api/data' && req.method === 'GET') return send(res, 200, db);
    if (p === '/api/meta' && req.method === 'GET') return send(res, 200, Object.fromEntries(Object.entries(db).map(([k, o]) => [k, o.t])));
    let m = /^\/api\/data\/(.+)$/.exec(p);
    if (m && req.method === 'PUT') { const k = decodeURIComponent(m[1]), b = JSON.parse((await read(req, 60e6)).toString()), cur = db[k];
      if (!/^bto-[\w:. -]{0,120}$/.test(k)) return send(res, 400, {error: 'bad key'});
      if (!b.force && cur && b.bt !== undefined && cur.t > b.bt) return send(res, 409, cur);   // someone saved since this client last synced
      const t = Math.max(Date.now(), (cur ? cur.t : 0) + 1); if (b.del) delete db[k]; else db[k] = {v: String(b.v), t}; persist(); return send(res, 200, {t}); }
    m = /^\/api\/model\/([\w.-]{1,100})$/.exec(p);
    if (m && req.method === 'PUT') { fs.writeFileSync(path.join(MODELS, m[1]), await read(req, 200e6)); return send(res, 200, {ok: 1}); }
    if (m && req.method === 'GET') { const f = path.join(MODELS, m[1]); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'application/octet-stream') : send(res, 404, {}); }
    send(res, 404, {error: 'not found'});
  } catch (e) { send(res, 500, {error: String(e.message || e)}); }
}).listen(PORT, () => console.log('BTO model on :' + PORT + ', data in ' + DIR));
