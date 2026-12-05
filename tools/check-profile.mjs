// Checks the published GitHub profile the way a visitor without a session sees it, and exits 1 naming every
// assertion that fails.
//
//   node check-profile.mjs [--url <url>] [--shots <dir>]
//
// --url defaults to https://github.com/JesusMurua (the profile). A branch preview is the file view of the README,
// e.g. https://github.com/JesusMurua/JesusMurua/blob/draft/README.md. --shots writes one full-page capture per theme
// and width to <dir>.
//
// It opens the page in Chromium with no stored session, in the light and the dark colour scheme, at 1440×900 and at
// 390×844, and asserts on what the browser actually rendered:
//   brand-first-screen              desktop: the README's brand image is whole inside the first screen, its
//                                   currentSrc is the one for the theme (jm-on-light / jm-on-dark), and at least 5% of
//                                   its rendered pixels carry the theme's letter colour against the background
//   site-link-first-screen-desktop  desktop: a link to jesusmurua.github.io inside the README, in the first screen
//   site-link-first-screen-phone    phone: a link to jesusmurua.github.io anywhere in the first screen of the profile
//   theme-variants                  the Fino logo and the architecture diagram load the file for the theme
//   cursor-blinks                   captures of the brand 550 ms apart differ; with reducedMotion 'reduce' they are
//                                   equal. Three captures, not two: a capture takes T ms, so a pair lands T/550 of the
//                                   time in the same phase of a 1.1 s blink; of two consecutive pairs one always
//                                   straddles a single phase change while T < 275
//   animations-play                 two captures of each README animation 1.5 s apart differ
//   no-broken-image                 every README image has naturalWidth > 0, after scrolling the page to the end
//   no-third-party-image            no README image is served from camo.githubusercontent.com
//   site-answers                    https://jesusmurua.github.io/ answers 200
//   certification-links             the README's Certifications line links 7 credentials (HackerRank 1, Talently 6),
//                                   and each answers 200 without a session, fetched with a browser's user agent
//
// The first screen: on the profile it is the viewport at scroll 0. On a file view the README starts lower than on
// the profile, so the first screen is the README's first 676 points: 900 minus the 224 where the README starts on
// the profile at 1440 wide. On a phone the first screen of the profile is the account's sidebar, which no README
// branch changes, so site-link-first-screen-phone always reads the live profile of the URL's owner.
//
// Blind spots: GitHub's mobile app (this is the browser); the profile seen with a session; and it reads GitHub's
// HTML (`article.markdown-body`), so a change in GitHub's markup reads as a missing README, never as a pass.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const URL_ = flag('--url') ?? 'https://github.com/JesusMurua';
const SHOTS = flag('--shots');
const SITE = 'https://jesusmurua.github.io/';
const SITE_HOST = 'jesusmurua.github.io';
const OWNER = new URL(URL_).pathname.split('/').filter(Boolean)[0];
const PROFILE = `https://github.com/${OWNER}`;
const IS_PROFILE = new URL(URL_).pathname.split('/').filter(Boolean).length === 1;
// Where the README starts on the profile at 1440×900, measured; it turns a file view's README into a first screen.
const README_TOP_ON_PROFILE = 224;

const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const SCHEMES = ['light', 'dark'];

const failures = [];
const passes = [];
const record = (name, where, ok, detail) => {
  const line = `${name} [${where}]${detail ? ` — ${detail}` : ''}`;
  (ok ? passes : failures).push(line);
};

// The file name a theme must load, for each themed image of the README. The brand has a still variant per theme
// (`-still`) that the README picks with reduced motion: Chromium does not apply prefers-reduced-motion inside an SVG
// loaded as an image, so the page's <source media> has to choose it.
const BRAND = { light: /\/jm-on-light\.svg(\?|$)/, dark: /\/jm-on-dark\.svg(\?|$)/ };
const BRAND_ANY = /\/jm-on-(light|dark)(-still)?\.svg(\?|$)/;
// The letters' colour the theme must show, and the share of the brand's pixels that must carry it. The file name
// alone would pass a swapped drawing; the pixels are what the visitor sees.
const INK = { light: [0x12, 0x10, 0x0e], dark: [0xef, 0xe9, 0xe1] };
const MIN_INK = 0.05;

/**
 * Share (0–1) of a capture's pixels within 48 of `ink` (RGB distance) and more than 48 away from the background,
 * read at the capture's top-left corner, which the drawing's margin leaves empty.
 */
async function inkShare(png, ink) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = [data[0], data[1], data[2]];
  const dist = (i, c) => Math.hypot(data[i] - c[0], data[i + 1] - c[1], data[i + 2] - c[2]);
  let hits = 0;
  for (let i = 0; i < data.length; i += info.channels) if (dist(i, ink) < 48 && dist(i, bg) > 48) hits++;
  return hits / (data.length / info.channels);
}
const FINO_LOGO = { light: /\/fino-logo\.png(\?|$)/, dark: /\/fino-logo-blanco\.png(\?|$)/ };
const DIAGRAM = { light: /\/fino-architecture\.png(\?|$)/, dark: /\/fino-architecture-dark\.png(\?|$)/ };
const ANIMATIONS = { restaurant: /\/fino-restaurant\.(gif|webp)(\?|$)/, phone: /\/fino-pos\.(gif|webp)(\?|$)/ };

const browser = await chromium.launch();

/** Opens `url` in a fresh context (no session) and waits for the README to render. */
async function open(url, viewport, colorScheme, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport, colorScheme, reducedMotion, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForSelector('article.markdown-body', { timeout: 30_000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  return { context, page };
}

/** The first screen in page coordinates: [top, bottom). */
async function firstScreen(page, viewportHeight) {
  if (IS_PROFILE) return { top: 0, bottom: viewportHeight };
  const top = await page.$eval('article.markdown-body', (a) => a.getBoundingClientRect().top + window.scrollY);
  return { top, bottom: top + (viewportHeight - README_TOP_ON_PROFILE) };
}

/** Every image of the README with its source, its box in page coordinates and whether it loaded. */
const readmeImages = (page) =>
  page.$$eval('article.markdown-body img', (imgs) =>
    imgs.map((img, index) => {
      const r = img.getBoundingClientRect();
      return {
        index,
        src: img.currentSrc || img.src,
        top: r.top + window.scrollY,
        bottom: r.bottom + window.scrollY,
        width: r.width,
        naturalWidth: img.naturalWidth,
        complete: img.complete,
      };
    }));

/** Waits until every README image inside [top, bottom) has finished loading, or 15 s. */
async function settle(page) {
  await page
    .waitForFunction(() => [...document.querySelectorAll('article.markdown-body img')]
      .filter((i) => i.getBoundingClientRect().top < window.innerHeight)
      .every((i) => i.complete), null, { timeout: 15_000 })
    .catch(() => {});
}

/** Scrolls to the end in steps so lazy images start loading, then waits for all of them. */
async function scrollAll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += Math.floor(window.innerHeight / 2)) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 150));
    }
  });
  await page
    .waitForFunction(() => [...document.querySelectorAll('article.markdown-body img')].every((i) => i.complete),
      null, { timeout: 30_000 })
    .catch(() => {});
}

const imgLocator = (page, index) => page.locator('article.markdown-body img').nth(index);
const same = (a, b) => Buffer.compare(a, b) === 0;
/** A capture of `loc`, retried: GitHub re-renders the README after load, which detaches the element mid-capture. */
async function shot(loc) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await loc.screenshot({ timeout: 15_000 });
    } catch (e) {
      if (attempt >= 3 || !/not attached|detached/i.test(String(e?.message))) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

/** Three captures of `loc`, 550 ms apart: half the brand's 1.1 s blink. */
async function captures(loc, page) {
  const shots = [];
  let took = 0;
  for (let i = 0; i < 3; i++) {
    if (i) await page.waitForTimeout(550);
    const t0 = performance.now();
    shots.push(await shot(loc));
    took = Math.max(took, performance.now() - t0);
  }
  shots.took = Math.round(took);
  return shots;
}

/** Every assertion that needs the browser, for each scheme and width. Its body keeps the loop's indentation. */
async function checkPages() {
for (const scheme of SCHEMES) {
  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const where = `${scheme} ${viewport.width}`;
    const { context, page } = await open(URL_, viewport, scheme);
    await settle(page);
    const screen = await firstScreen(page, viewport.height);
    const images = await readmeImages(page);
    const brand = images.find((i) => BRAND_ANY.test(i.src));

    if (vpName === 'desktop') {
      // brand-first-screen
      if (!brand) record('brand-first-screen', where, false, 'the README has no brand image (jm-on-light / jm-on-dark)');
      else {
        const whole = brand.top >= screen.top && brand.bottom <= screen.bottom && brand.width > 0 && brand.naturalWidth > 0;
        const ink = await inkShare(await shot(imgLocator(page, brand.index)), INK[scheme]);
        const themed = BRAND[scheme].test(brand.src) && ink >= MIN_INK;
        record('brand-first-screen', where, whole && themed,
          `${path.basename(new URL(brand.src).pathname)} at ${Math.round(brand.top)}–${Math.round(brand.bottom)}, `
          + `${(ink * 100).toFixed(1)}% of its pixels in the theme's ink, `
          + `first screen ${Math.round(screen.top)}–${Math.round(screen.bottom)}${themed ? '' : ', wrong theme'}`
          + `${brand.naturalWidth > 0 ? '' : ', not loaded'}`);
      }

      // site-link-first-screen-desktop
      const links = await page.$$eval('article.markdown-body a[href]', (as, host) =>
        as.filter((a) => { try { return new URL(a.href).hostname === host; } catch { return false; } })
          .map((a) => { const r = a.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY, h: r.height }; }),
      SITE_HOST);
      const inScreen = links.filter((l) => l.h > 0 && l.top >= screen.top && l.bottom <= screen.bottom);
      record('site-link-first-screen-desktop', where, inScreen.length > 0,
        links.length ? `${inScreen.length} of ${links.length} README link(s) to ${SITE_HOST} in the first screen`
          : `the README has no link to ${SITE_HOST}`);

      // cursor-blinks, moving half
      if (!brand) record('cursor-blinks', where, false, 'no brand image to capture');
      else {
        const shots = await captures(imgLocator(page, brand.index), page);
        const moves = !same(shots[0], shots[1]) || !same(shots[1], shots[2]);
        record('cursor-blinks', where, moves,
          `${moves ? 'blinks' : 'three captures 550 ms apart are equal'} (slowest capture ${shots.took} ms)`);
      }

      // animations-play
      for (const [name, re] of Object.entries(ANIMATIONS)) {
        const anim = images.find((i) => re.test(i.src));
        if (!anim) { record('animations-play', where, false, `no ${name} animation in the README`); continue; }
        const loc = imgLocator(page, anim.index);
        await loc.scrollIntoViewIfNeeded();
        await page.waitForFunction((i) => document.querySelectorAll('article.markdown-body img')[i].complete, anim.index,
          { timeout: 30_000 }).catch(() => {});
        const a = await shot(loc);
        await page.waitForTimeout(1500);
        const b = await shot(loc);
        record('animations-play', where, !same(a, b),
          `${path.basename(new URL(anim.src).pathname)}: ${same(a, b) ? 'two captures 1.5 s apart are equal' : 'plays'}`);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    } else {
      // site-link-first-screen-phone: the profile's first screen, whatever the README branch.
      const target = IS_PROFILE ? { page, context: null } : await open(PROFILE, viewport, scheme);
      const n = await target.page.$$eval('a[href]', (as, args) =>
        as.filter((a) => {
          let host;
          try { host = new URL(a.href).hostname; } catch { return false; }
          const r = a.getBoundingClientRect();
          return host === args.host && r.height > 0 && r.width > 0 && r.top + window.scrollY >= 0
            && r.bottom + window.scrollY <= args.h;
        }).length, { host: SITE_HOST, h: viewport.height });
      record('site-link-first-screen-phone', where, n > 0,
        `${n} link(s) to ${SITE_HOST} in the first ${viewport.height} points of ${IS_PROFILE ? 'the page' : PROFILE}`);
      if (target.context) await target.context.close();
    }

    // theme-variants
    const logo = images.find((i) => /\/fino-logo(-blanco)?\.png(\?|$)/.test(i.src));
    const diagram = images.find((i) => /\/fino-architecture(-dark)?\.png(\?|$)/.test(i.src));
    const name = (i) => (i ? path.basename(new URL(i.src).pathname) : 'missing');
    record('theme-variants', where, !!logo && FINO_LOGO[scheme].test(logo.src),
      `Fino logo ${name(logo)}`);
    record('theme-variants', where, !!diagram && DIAGRAM[scheme].test(diagram.src),
      `diagram ${name(diagram)}`);

    // no-broken-image and no-third-party-image, over the whole README
    await scrollAll(page);
    const all = await readmeImages(page);
    const broken = all.filter((i) => !(i.naturalWidth > 0));
    record('no-broken-image', where, broken.length === 0,
      broken.length ? `${broken.length} of ${all.length}: ${broken.map((i) => i.src).join(', ')}` : `${all.length} image(s) loaded`);
    const camo = all.filter((i) => { try { return new URL(i.src).hostname === 'camo.githubusercontent.com'; } catch { return false; } });
    record('no-third-party-image', where, camo.length === 0,
      camo.length ? `${camo.length} image(s) through camo.githubusercontent.com` : `${all.length} image(s), none through camo`);

    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      const file = path.join(SHOTS, `${scheme}-${viewport.width}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(`capture: ${path.resolve(file)}`);
    }
    await context.close();
  }

  // cursor-blinks, still half: the same capture pair with reduced motion must not change.
  const where = `${scheme} 1440 reduced-motion`;
  const { context, page } = await open(URL_, VIEWPORTS.desktop, scheme, 'reduce');
  await settle(page);
  const brand = (await readmeImages(page)).find((i) => BRAND_ANY.test(i.src));
  if (!brand) record('cursor-blinks', where, false, 'no brand image to capture');
  else {
    const shots = await captures(imgLocator(page, brand.index), page);
    const still = same(shots[0], shots[1]) && same(shots[1], shots[2]);
    record('cursor-blinks', where, still,
      `${path.basename(new URL(brand.src).pathname)}: ${still ? 'still' : 'moves with reduced motion'}`);
  }
  await context.close();
}
}

// The credentials the Certifications line links, and a browser's user agent: the issuers answer a bare client
// differently from a visitor.
const CERTIFICATION_LINKS = 7;
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** certification-links: the links of the paragraphs under the README's «Certifications» heading, each fetched. */
async function checkCertifications() {
  const { context, page } = await open(URL_, VIEWPORTS.desktop, 'light');
  const links = await page.$$eval('article.markdown-body h2', (hs) => {
    const h = hs.find((x) => x.textContent.trim() === 'Certifications');
    if (!h) return null;
    const out = [];
    // GitHub wraps a heading in div.markdown-heading; the line is the paragraphs after it, up to the next block.
    for (let el = (h.closest('.markdown-heading') ?? h).nextElementSibling; el && el.tagName === 'P'; el = el.nextElementSibling) {
      out.push(...[...el.querySelectorAll('a[href]')].map((a) => a.href));
    }
    return out;
  });
  await context.close();
  if (!links) { record('certification-links', 'README', false, 'no «Certifications» heading'); return; }
  record('certification-links', 'README', links.length === CERTIFICATION_LINKS, `${links.length} link(s) (want ${CERTIFICATION_LINKS})`);
  for (const url of links) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': BROWSER_UA }, signal: AbortSignal.timeout(30_000) });
      record('certification-links', url, res.status === 200, `HTTP ${res.status}`);
    } catch (e) {
      record('certification-links', url, false, String(e?.message ?? e));
    }
  }
}

// A run that throws has no verdict on the assertions it did not reach, so it is red by name, never a bare crash.
try {
  await checkPages();
} catch (e) {
  record('check-crashed', 'run', false, String(e?.message ?? e).split('\n')[0]);
}
try {
  await checkCertifications();
} catch (e) {
  record('check-crashed', 'certifications', false, String(e?.message ?? e).split('\n')[0]);
}
await browser.close();

// site-answers
try {
  const res = await fetch(SITE, { redirect: 'follow' });
  record('site-answers', SITE, res.status === 200, `HTTP ${res.status}`);
} catch (e) {
  record('site-answers', SITE, false, String(e?.message ?? e));
}

console.log(`checked ${URL_}`);
for (const p of passes) console.log(`  ok    ${p}`);
for (const f of failures) console.log(`  FAIL  ${f}`);
const failed = [...new Set(failures.map((f) => f.split(' ')[0]))];
if (failed.length) {
  console.log(`\nred: ${failed.join(', ')}`);
  // exitCode, not exit(): exiting while fetch's socket closes trips a libuv assertion on Windows (exit 127).
  process.exitCode = 1;
} else {
  console.log('\ngreen: every assertion holds');
}
