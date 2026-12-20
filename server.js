// ডোমেইন খোঁজ: কোনো বাইরের প্যাকেজ লাগে না। Node 18+ হলেই চলে।
const http = require('http');
const fs = require('fs');
const path = require('path');

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const PORT = process.env.PORT || 3000;
const RDAP = process.env.RDAP_BASE || 'https://rdap.org/domain/';
const TRUST_PROXY = process.env.TRUST_PROXY === '1' || process.env.RENDER === 'true'; // Render বা nginx এর পেছনে চললে আসল IP নেয়
const PUB = __dirname;
const PUBLIC_FILES = new Set(['index.html']); // শুধু এই ফাইল বাইরে থেকে খোলা যাবে (server.js, config.json নয়)
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

// ---------- ডোমেইন যাচাই ----------
const cache = new Map();
async function check(domain) {
  const c = cache.get(domain);
  if (c && Date.now() - c.t < 10 * 60 * 1000) return c.status;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  let status = 'unknown';
  try {
    const r = await fetch(RDAP + domain, { signal: ctl.signal, redirect: 'follow', headers: { accept: 'application/rdap+json' } });
    if (r.status === 404) status = 'available';
    else if (r.status === 200) status = 'taken';
  } catch (e) { /* টাইমআউট বা নেটওয়ার্ক ত্রুটি: unknown থাকবে */ }
  finally { clearTimeout(timer); }
  if (status !== 'unknown') {
    if (cache.size > 5000) cache.clear();
    cache.set(domain, { t: Date.now(), status });
  }
  return status;
}

// ---------- ইনপুট পরিষ্কার ----------
function parseName(raw) {
  let s = String(raw || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
  const parts = s.split('.');
  const label = parts[0];
  const typedTld = parts.length > 1 ? parts.slice(1).join('.') : '';
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) return null;
  return { label, typedTld };
}

// ---------- রেট লিমিট (প্রতি IP-তে মিনিটে ৩০) ----------
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const h = (hits.get(ip) || []).filter(t => now - t < 60000);
  h.push(now);
  hits.set(ip, h);
  if (hits.size > 10000) hits.clear();
  return h.length > 30;
}
function clientIp(req) {
  if (TRUST_PROXY) return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  return req.socket.remoteAddress;
}

function json(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}

async function api(req, res, url) {
  if (limited(clientIp(req))) return json(res, 429, { error: 'অনেক বেশি অনুরোধ। এক মিনিট পরে আবার চেষ্টা করুন।' });
  const p = parseName(url.searchParams.get('name'));
  if (!p) return json(res, 400, { error: 'শুধু ইংরেজি অক্ষর, সংখ্যা ও হাইফেন (-) দিয়ে নাম লিখুন।' });
  let tlds = cfg.tlds.slice();
  if (p.typedTld) {
    if (!cfg.tlds.includes(p.typedTld)) return json(res, 400, { error: '".' + p.typedTld.slice(0, 20).replace(/[^a-z0-9.]/g, '') + '" এই সাইটে যাচাই করা হয় না। শুধু নামটি লিখে খুঁজুন।' });
    tlds = [p.typedTld].concat(tlds.filter(t => t !== p.typedTld));
  }
  const results = await Promise.all(tlds.map(async tld => {
    const domain = p.label + '.' + tld;
    const status = await check(domain);
    const buy = status === 'available' ? cfg.registrars.map(r => ({ name: r.name, url: r.url.replace('{domain}', encodeURIComponent(domain)) })) : [];
    return { domain, tld, status, buy };
  }));
  json(res, 200, { name: p.label, results });
}

// ---------- ফাইল সার্ভ ----------
function sendFile(res, file, transform) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('পাওয়া যায়নি'); }
    const ext = path.extname(file);
    if (transform && ext === '.html') data = Buffer.from(transform(data.toString('utf8')));
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=86400' });
    res.end(data);
  });
}
const fill = s => s.replace(/\{\{SITE_URL\}\}/g, cfg.siteUrl).replace(/\{\{SITE_NAME\}\}/g, cfg.siteName);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (url.pathname === '/api/check') return await api(req, res, url);
    if (url.pathname === '/robots.txt') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('User-agent: *\nAllow: /\n\nSitemap: ' + cfg.siteUrl + '/sitemap.xml\n');
    }
    if (url.pathname === '/sitemap.xml') {
      res.writeHead(200, { 'content-type': 'application/xml; charset=utf-8' });
      return res.end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' + cfg.siteUrl + '/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n');
    }
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    if (!PUBLIC_FILES.has(rel)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('পাওয়া যায়নি'); }
    sendFile(res, path.join(PUB, rel), fill);
  } catch (e) {
    json(res, 500, { error: 'সার্ভারে সমস্যা হয়েছে।' });
  }
});
server.listen(PORT, () => console.log('চলছে: http://localhost:' + PORT));
