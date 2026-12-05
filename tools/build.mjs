// Draws Fino's architecture as cards, brand logos and coloured flows, and renders it in two themes:
// ../assets/fino-architecture.png (light) and ../assets/fino-architecture-dark.png (GitHub's dark background).
// Run from this folder: `npm ci && npx playwright install chromium && node build.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as si from 'simple-icons';
import { chromium } from 'playwright';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(DIR, '..', 'assets');
const base64 = (file) => fs.readFileSync(path.join(ASSETS, file)).toString('base64');

// Counted when the diagram is rebuilt, from the workspace root:
// `ls fino-shared/gates/check-*.mjs | grep -v "[.]test[.]" | wc -l` (63 on 2026-12-05).
const GATES = 63;

const THEMES = {
  light: {
    out: 'fino-architecture.png',
    logo: 'fino-logo.png',
    bg: '#F5F7FA', ink: '#1D2433', muted: '#4F5869', groupBg: '#EEF2F9', groupBorder: '#C9D2E3', groupInk: '#4A5568',
    card: '#fff', shadow: '0 6px 18px rgba(30,45,80,.08), 0 1px 3px rgba(30,45,80,.08)',
    tagBg: '#F0F3F8', tagInk: '#4A5568', ci: '#24292F',
    api: 'linear-gradient(160deg,#ffffff 0%,#EAF7F0 100%)', apiBorder: '#BFE5D0', apiInk: '#3F4A5C',
    apiShadow: '0 12px 30px rgba(31,138,91,.18), 0 2px 6px rgba(30,45,80,.08)',
    // A brand mark darker than this is drawn as is; the dark theme lifts it so it shows on a dark card.
    lift: null,
  },
  dark: {
    out: 'fino-architecture-dark.png',
    logo: 'fino-logo-blanco.png',
    bg: '#0D1117', ink: '#E6EDF3', muted: '#9DA7B3', groupBg: '#11161D', groupBorder: '#30363D', groupInk: '#9DA7B3',
    card: '#161B22', shadow: '0 6px 18px rgba(0,0,0,.35), 0 1px 3px rgba(0,0,0,.4)',
    tagBg: '#21262D', tagInk: '#C9D1D9', ci: '#8B949E',
    api: 'linear-gradient(160deg,#161B22 0%,#12261D 100%)', apiBorder: '#1F6F4A', apiInk: '#C9D1D9',
    apiShadow: '0 12px 30px rgba(31,138,91,.25), 0 2px 6px rgba(0,0,0,.4)',
    lift: '#E6EDF3',
  },
};

const luminance = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function render(T) {
  const icon = (i, size = 26, color) => {
    let fill = color ?? i.hex;
    if (T.lift && luminance(fill) < 0.2) fill = T.lift.slice(1);
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-label="${i.title}"><path fill="#${fill}" d="${i.path}"/></svg>`;
  };
  const pill = (text, bg, fg = '#fff') => `<span class="pill" style="background:${bg};color:${fg}">${text}</span>`;

  const C = {
    front: '#3B6FD8', api: '#1F8A5B', data: '#0E9F8E', pay: '#6D5BD0', delivery: '#EF6B57', mail: '#55627A', ci: T.ci,
  };

  const card = ({ x, y, w, h, accent, icons, title, sub, tag = '' }) => `
  <div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--accent:${accent}">
    <div class="bar"></div>
    <div class="head"><div class="icons">${icons}</div><div class="title">${title}</div>${tag}</div>
    <div class="sub">${sub}</div>
  </div>`;

  // A flow leaves and enters horizontally. Points are [x, y].
  const flow = ([x1, y1], [x2, y2], color, label = '', dashed = false, both = false) => {
    const mx = (x1 + x2) / 2;
    const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    const id = color.slice(1);
    const lx = mx, ly = (y1 + y2) / 2;
    return `<path d="${d}" stroke="${color}" stroke-width="3.5" fill="none" ${dashed ? 'stroke-dasharray="9 8"' : ''}
            marker-end="url(#a${id})" ${both ? `marker-start="url(#s${id})"` : ''} stroke-linecap="round"/>
          ${label ? `<g><rect x="${lx - label.length * 4.7 - 13}" y="${ly - 16}" width="${label.length * 9.4 + 26}" height="32" rx="16" fill="${color}"/>
          <text x="${lx}" y="${ly + 6}" text-anchor="middle" class="flabel">${label}</text></g>` : ''}`;
  };
  const markers = Object.values(C).map((c) => `
  <marker id="a${c.slice(1)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>
  <marker id="s${c.slice(1)}" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M10,0 L0,5 L10,10 z" fill="${c}"/></marker>`).join('');

  // Three columns, and the bottom row sits on the same three.
  const L = { x: 48, w: 432 }, M = { x: 620, w: 382 }, R = { x: 1140, w: 412 };
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width:${W}px; height:${H}px; font-family: 'Segoe UI', Inter, system-ui, sans-serif; background:${T.bg}; position:relative; overflow:hidden; }
  .title { font-size: 22px; font-weight: 700; color:${T.ink}; white-space:nowrap; }
  h1 { position:absolute; left:48px; top:30px; font-size:32px; font-weight:800; color:${T.ink}; letter-spacing:-0.5px; }
  h1 + p { position:absolute; left:48px; top:76px; font-size:18px; color:${T.muted}; }
  .group { position:absolute; border:2px dashed ${T.groupBorder}; border-radius:24px; background:${T.groupBg}; }
  .glabel { position:absolute; display:flex; align-items:center; gap:8px; font-size:15px; font-weight:700; color:${T.groupInk}; text-transform:uppercase; letter-spacing:1px; }
  .card { position:absolute; background:${T.card}; border-radius:18px; box-shadow: ${T.shadow}; padding:16px 20px 14px 26px; overflow:hidden; }
  .card .bar { position:absolute; left:0; top:0; bottom:0; width:7px; background:var(--accent); }
  .head { display:flex; align-items:center; gap:12px; }
  .icons { display:flex; gap:8px; align-items:center; }
  .sub { margin-top:8px; font-size:17px; line-height:1.38; color:${T.muted}; }
  .pill { display:inline-block; padding:3px 10px; border-radius:999px; font-size:13.5px; font-weight:700; }
  .tag { margin-left:auto; font-size:13px; font-weight:700; padding:4px 10px; border-radius:999px; background:${T.tagBg}; color:${T.tagInk}; display:flex; gap:6px; align-items:center; }
  svg.flows { position:absolute; left:0; top:0; }
  .flabel { font-size:15px; font-weight:700; fill:#fff; font-family:'Segoe UI', Inter, sans-serif; }
  .api { position:absolute; border-radius:24px; background:${T.api}; box-shadow: ${T.apiShadow}; border:2px solid ${T.apiBorder}; padding:26px 28px; overflow:hidden; }
  .api img { height:46px; }
  .api .title { font-size:27px; margin-top:14px; }
  .api ul { margin-top:10px; padding-left:20px; font-size:17.5px; color:${T.apiInk}; line-height:1.62; }
</style></head><body>
<h1>How Fino fits together</h1>
<p>Six repositories, one product: the till keeps selling offline, the API owns the truth, and both sides run the same contract tests.</p>

<svg class="flows" width="${W}" height="${H}"><defs>${markers}</defs>
  ${flow([462, 232], [618, 372], C.front)}
  ${flow([462, 366], [618, 412], C.front)}
  ${flow([462, 500], [618, 452], C.front)}
  ${flow([462, 683], [618, 512], C.mail, 'print jobs')}
  ${flow([1002, 360], [1138, 186], C.data, 'EF Core')}
  ${flow([1002, 414], [1138, 326], C.pay, '', false, true)}
  ${flow([1138, 466], [1002, 466], C.delivery, 'webhooks')}
  ${flow([1002, 518], [1138, 606], C.mail)}
</svg>

<div class="group" style="left:${L.x}px;top:122px;width:${L.w}px;height:470px"></div>
<div class="glabel" style="left:72px;top:134px">${icon(si.siVercel, 16)} Front ends · Vercel</div>
${card({ x: 72, y: 168, w: 390, h: 128, accent: C.front, icons: icon(si.siAngular, 28) + icon(si.siPwa, 28), title: 'Business app', sub: 'Angular 22 PWA · point of sale, back office, kitchen display, kiosk · sells offline' })}
${card({ x: 72, y: 302, w: 390, h: 128, accent: C.front, icons: icon(si.siAngular, 28), title: 'Admin console', tag: '<span class="tag">internal</span>', sub: 'Angular 22 · tenants, plans, overrides, billing' })}
${card({ x: 72, y: 436, w: 390, h: 128, accent: C.front, icons: icon(si.siNextdotjs, 28), title: 'finomx.app', sub: 'Next.js · a page per industry, demo requests' })}
${card({ x: 72, y: 622, w: 390, h: 122, accent: C.mail, icons: icon(si.siDotnet, 30) + icon(si.siBluetooth, 24, '0082FC'), title: 'Print bridge', sub: '.NET Windows service · ESC/POS printers, or Web Bluetooth' })}

<div class="api" style="left:${M.x}px;top:262px;width:${M.w}px;height:336px">
  <img src="data:image/png;base64,${base64(T.logo)}" alt="Fino">
  <div class="title">Fino API</div>
  <ul><li>.NET 10 · ASP.NET Core · EF Core</li><li>REST + SignalR, kitchen and floor live</li><li>Clean Architecture · unit of work</li><li>Multi-tenant · server-owned totals</li></ul>
  <div class="tag" style="position:absolute;right:22px;top:30px">${icon(si.siRender, 15)} Render ${icon(si.siDocker, 16)} Docker</div>
</div>

${card({ x: R.x, y: 126, w: R.w, h: 118, accent: C.data, icons: icon(si.siPostgresql, 30) + icon(si.siSupabase, 28), title: 'PostgreSQL', sub: 'hosted on Supabase · integer cents, frozen sales' })}
${card({ x: R.x, y: 266, w: R.w, h: 118, accent: C.pay, icons: icon(si.siStripe, 30) + icon(si.siMercadopago, 30) + pill('Clip', '#FF5F00'), title: 'Payments', sub: 'subscriptions and card terminals' })}
${card({ x: R.x, y: 406, w: R.w, h: 118, accent: C.delivery, icons: icon(si.siUbereats, 30) + pill('Rappi', '#FF441F') + pill('DiDi Food', '#FC6A03'), title: 'Delivery', sub: 'orders arrive by webhook, mapped to the menu' })}
${card({ x: R.x, y: 546, w: R.w, h: 118, accent: C.mail, icons: icon(si.siResend, 26), title: 'Email', sub: 'Resend · transactional mail' })}

${card({ x: L.x, y: 780, w: L.w, h: 146, accent: C.ci, icons: icon(si.siGithubactions, 30) + icon(si.siDocker, 28), title: 'CI/CD', sub: 'GitHub Actions on GitHub-hosted, Blacksmith and self-hosted runners · PR-only to production · deploys verified by commit' })}
${card({ x: M.x, y: 780, w: M.w, h: 146, accent: C.api, icons: icon(si.siGithub, 28), title: 'Shared contracts', sub: `JSON fixtures the app and the API both run, and ${GATES} gates in the git hooks and CI` })}
${card({ x: R.x, y: 780, w: R.w, h: 146, accent: '#F38020', icons: icon(si.siCloudflare, 32), title: 'Cloudflare', sub: 'DNS and email routing for finomx.app' })}
</body></html>`;
}

const W = 1600, H = 960;
const browser = await chromium.launch();
for (const [name, T] of Object.entries(THEMES)) {
  const htmlPath = path.join(DIR, `architecture-${name}.html`);
  fs.writeFileSync(htmlPath, render(T));
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(htmlPath).href);
  await page.waitForTimeout(500);
  // A card that clips its text is a broken diagram, so the build refuses it.
  const clipped = await page.$$eval('.card, .api', (els) =>
    els.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)
       .map((e) => e.querySelector('.title')?.textContent));
  if (clipped.length) { await browser.close(); console.error(`clipped (${name}):`, clipped.join(', ')); process.exit(1); }
  const out = path.join(ASSETS, T.out);
  await page.screenshot({ path: out });
  await page.close();
  console.log('wrote', out, fs.statSync(out).size, 'bytes');
}
await browser.close();
