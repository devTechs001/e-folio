'use strict';
/**
 * Phase 54 — fetch a live project site and extract its real details
 * (title, description, images, tech stack) into the shape the Project
 * schema expects, so the dashboard's "add project" modal can prefill the
 * form and publish the project straight onto the public projects page.
 *
 * The owner pastes the URL of the deployed site; this service fetches it
 * server-side (the browser cannot, cross-origin) and returns a `preview`
 * object. It only reports what is actually in the page — it never invents
 * a title, description or tech. What it cannot see (category, pricing,
 * milestones...) is left to the form.
 *
 * Safety: the URL is user input, so it is validated before any request —
 * http/https only, no localhost, and every DNS result must be a public
 * address (blocks loopback, RFC1918, link-local / cloud metadata,
 * multicast and reserved ranges). The fetch itself is bounded: an 8s
 * timeout and a 2MB body cap.
 */

const dns = require('node:dns');
const net = require('node:net');

const FETCH_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_TECHNOLOGIES = 8;
const MAX_DESCRIPTION_CHARS = 2000; // matches the Project schema limit
const MAX_IMAGES = 3;
const USER_AGENT = 'e-folio-project-fetcher/1.0 (portfolio site details; not a search engine)';

/* -------------------------------------------------------------------------- */
/* Address validation                                                         */
/* -------------------------------------------------------------------------- */

const IPV4_PRIVATE_RANGES = [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16], // link-local — includes 169.254.169.254 cloud metadata
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.0.2.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['198.51.100.0', 24],
    ['203.0.113.0', 24],
    ['224.0.0.0', 4], // multicast
    ['240.0.0.0', 4]  // reserved + broadcast
];

function ipv4ToLong(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return null;
    let value = 0;
    for (const part of parts) {
        if (!/^\d{1,3}$/.test(part)) return null;
        const n = Number(part);
        if (n > 255) return null;
        value = value * 256 + n;
    }
    return value >>> 0;
}

function isPrivateIpv4(ip) {
    const long = ipv4ToLong(ip);
    if (long === null) return true; // unparseable => not provably public
    for (const [base, bits] of IPV4_PRIVATE_RANGES) {
        const baseLong = ipv4ToLong(base);
        const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
        if ((long & mask) === (baseLong & mask)) return true;
    }
    return false;
}

/**
 * True when the IP address is loopback, private, link-local, multicast or
 * otherwise not a public internet address. Unparseable input is treated as
 * private (fail closed).
 */
function isPrivateAddress(ip) {
    if (!ip) return true;
    const addr = String(ip).toLowerCase().replace(/^\[|\]$/g, '');
    // Plain IPv4 literal
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(addr)) return isPrivateIpv4(addr);
    // IPv4-mapped IPv6
    const mapped = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIpv4(mapped[1]);
    // IPv6
    if (addr === '::1' || addr === '::') return true;
    if (addr[0] === 'f' && 'cdef'.includes(addr[1])) return true; // fc00::/7 unique-local + fe80::/10 link-local
    if (addr.startsWith('ff')) return true; // multicast
    if (addr.startsWith('64:ff9b')) return true; // NAT64
    return false;
}

/**
 * Validate a user-supplied URL before the server makes any request for it.
 * Throws with a visitor-safe message when the URL must not be fetched.
 */
async function assertSafeUrl(rawUrl) {
    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new Error('Enter a full http or https URL, e.g. https://your-project.netlify.app');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Only http and https URLs can be fetched');
    }
    const host = parsed.hostname.replace(/^\[|\]$/g, '');
    if (host.toLowerCase() === 'localhost') {
        throw new Error('This URL cannot be fetched');
    }
    const ip = net.isIP(host);
    if (ip !== 0) {
        // Literal IP in the URL — no DNS step, check directly.
        if (isPrivateAddress(host)) {
            throw new Error('This URL cannot be fetched');
        }
        return parsed;
    }
    // Hostname: resolve and require EVERY result to be public.
    let addresses;
    try {
        const results = await dns.promises.lookup(host, { all: true, verbatim: true });
        addresses = results.map(r => r.address);
    } catch {
        throw new Error('Could not resolve that domain — check the URL');
    }
    if (!addresses.length || addresses.some(isPrivateAddress)) {
        throw new Error('This URL cannot be fetched');
    }
    return parsed;
}

/* -------------------------------------------------------------------------- */
/* Fetch                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Fetch the page body as text. Bounded: 8s timeout, 2MB cap, and the final
 * URL (after redirects) is re-validated so a public host cannot redirect
 * the server at an internal one.
 *
 * `options.skipSafetyCheck` exists for the test suite only (it runs a local
 * HTTP server on 127.0.0.1 to exercise the fetch/reader/parse pipeline);
 * every production call path leaves the check on.
 */
async function fetchSiteHtml(url, options = {}) {
    if (!options.skipSafetyCheck) {
        await assertSafeUrl(url);
    }
    let response;
    try {
        response = await fetch(url, {
            method: 'GET',
            redirect: 'follow',
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            headers: {
                'user-agent': USER_AGENT,
                accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
                'accept-language': 'en'
            }
        });
    } catch (err) {
        if (err && err.name === 'TimeoutError') {
            throw new Error('The site took too long to respond (8 second limit)');
        }
        throw new Error('Could not reach that site — check the URL and try again');
    }
    // A redirect may land on an internal address the original hostname did
    // not reveal. Re-check the final URL before reading the body.
    if (response.url && !options.skipSafetyCheck) {
        await assertSafeUrl(response.url);
    }
    if (!response.ok) {
        throw new Error(`The site answered with status ${response.status} — is the URL right?`);
    }
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType && !contentType.includes('html') && !contentType.includes('text/')) {
        throw new Error('That URL does not point at an HTML page');
    }
    if (!response.body) {
        throw new Error('The site did not return a page body');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let html = '';
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
            total += value.byteLength;
            if (total > MAX_BODY_BYTES) {
                throw new Error('The page is too large to analyse (2MB limit)');
            }
            html += decoder.decode(value, { stream: true });
        }
    }
    html += decoder.decode();
    return { html, finalUrl: response.url || url };
}

/* -------------------------------------------------------------------------- */
/* Parse                                                                      */
/* -------------------------------------------------------------------------- */

function decodeEntities(text) {
    return String(text)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&#(\d+);/g, (_, code) => {
            try { return String.fromCodePoint(Number(code)); } catch { return ' '; }
        })
        .replace(/\s+/g, ' ')
        .trim();
}

function getMeta(html, names) {
    for (const name of names) {
        const re = new RegExp(
            `<meta[^>]+(?:name|property)\\s*=\\s*["']${name.replace(/[.*+?^${}()|[\\]\\\\]/gi, '\\$&')}["'][^>]*>`,
            'i'
        );
        const tag = html.match(re);
        if (tag) {
            const content = tag[0].match(/content\s*=\s*["']([^"']*)["']/i);
            if (content && content[1].trim()) return decodeEntities(content[1]);
        }
    }
    return '';
}

function cleanTitle(raw, host) {
    let title = decodeEntities(raw);
    if (!title) return '';
    // "HomeScape Platform — Property Discovery" → "HomeScape Platform"
    title = title.replace(/\s*[|\-–—]\s*[^|\-–—]{2,60}$/g, '').trim();
    if (title.length < 3) title = decodeEntities(raw); // the trim ate everything
    if (host && title.toLowerCase().includes(host.toLowerCase())) {
        title = title.replace(new RegExp(`\\s*[-–|]?\s*${host}`, 'i'), '').trim() || title;
    }
    title = title.trim();
    // Under 3 characters is noise (a bare "x" title), not a project name —
    // report nothing rather than prefill garbage.
    if (title.length < 3) return '';
    return title.slice(0, 100); // Project.title maxlength
}

function extractImages(html, baseUrl) {
    const found = [];
    const push = (src) => {
        if (!src) return;
        src = decodeEntities(src).trim();
        if (!src || src.startsWith('data:')) return;
        if (/(pixel|spacer|transparent|1x1|loading|spinner|clear-?fix|emoji|flag)/i.test(src)) return;
        let absolute = src;
        try {
            absolute = new URL(src, baseUrl).toString();
        } catch {
            return; // relative URL that cannot be resolved
        }
        if (!/^https?:/i.test(absolute)) return;
        if (!found.includes(absolute)) found.push(absolute);
    };
    // Open Graph / Twitter cards first — they are the canonical poster.
    push(getMeta(html, ['og:image', 'og:image:secure_url', 'twitter:image']));
    // Then the page's own images, in document order.
    const imgRe = /<img\b[^>]*>/gi;
    let match;
    while ((match = imgRe.exec(html)) && found.length < MAX_IMAGES) {
        const tag = match[0];
        const src =
            tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) ||
            tag.match(/\bdata-src\s*=\s*["']([^"']+)["']/i) ||
            tag.match(/\bsrcset\s*=\s*["']([^"'\s,]+)/i);
        if (src) push(src[1]);
    }
    return found.slice(0, MAX_IMAGES);
}

/** Known framework / platform signatures, in display order. */
const TECH_SIGNATURES = [
    [/__NEXT_DATA__|\/_next\/static|\/_next\//i, 'Next.js'],
    [/data-reactroot|react-dom|\/react[^a-z0-9]/i, 'React'],
    [/__NUXT__|\/_nuxt\//i, 'Nuxt.js'],
    [/vue\.js|vue@|data-v-[0-9a-f]{6,}|vue-router/i, 'Vue.js'],
    [/data-svelte|\.svelte\b|svelte@/i, 'Svelte'],
    [/ng-version|ng-app\s*=|ng-controller\s*=|angular@|angular\.js/i, 'Angular'],
    [/\/_astro\/|astro-island|astro-component/i, 'Astro'],
    [/\/@vite\/|\/_vite\/|vite@|vite\.js/i, 'Vite'],
    [/three\.min\.js|three\.module|THREE\./i, 'Three.js'],
    [/gatsby|\/__generated__\//i, 'Gatsby'],
    [/wp-content|wp-includes|wordpress/i, 'WordPress'],
    [/cdn\.shopify\.com|shopify\.theme/i, 'Shopify'],
    [/framerusercontent|framer\.com/i, 'Framer'],
    [/\bwebflow\b/i, 'Webflow'],
    [/tailwind/i, 'Tailwind CSS'],
    [/socket\.io|socket_io/i, 'Socket.io']
];

const GENERATOR_LABELS = {
    wordpress: 'WordPress',
    nuxt: 'Nuxt.js',
    'nuxt 3': 'Nuxt.js',
    astro: 'Astro',
    jekyll: 'Jekyll',
    hugo: 'Hugo',
    'ghost': 'Ghost',
    webflow: 'Webflow',
    squarespace: 'Squarespace',
    wix: 'Wix',
    gatsby: 'Gatsby',
    next: 'Next.js',
    'next.js': 'Next.js'
};

function extractTechnologies(html, host) {
    const labels = [];
    const add = (label) => {
        if (!label) return;
        if (!labels.some(l => l.toLowerCase() === label.toLowerCase())) labels.push(label);
    };
    // <meta name="generator"> is the most reliable signal.
    const generator = getMeta(html, ['generator']).toLowerCase();
    for (const [needle, label] of Object.entries(GENERATOR_LABELS)) {
        if (generator.includes(needle)) add(label);
    }
    for (const [pattern, label] of TECH_SIGNATURES) {
        if (pattern.test(html)) add(label);
    }
    // Hosting from the URL itself.
    if (/\.netlify\.(app|com)$/.test(host)) add('Netlify');
    if (/\.vercel\.app$/.test(host)) add('Vercel');
    if (/\.github\.io$/.test(host)) add('GitHub Pages');
    return labels.slice(0, MAX_TECHNOLOGIES);
}

function extractFullDescription(html) {
    // The first substantial paragraph in <main>/<article>, else anywhere in
    // the body. Script/style/header/nav/footer content is stripped first.
    const stripped = html
        .replace(/<script\b[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[\s\S]*?<\/style>/gi, '')
        .replace(/<head\b[\s\S]*?<\/head>/gi, '')
        .replace(/<(nav|header|footer|aside|noscript)\b[\s\S]*?<\/\1>/gi, '');
    let scope = stripped;
    const main = stripped.match(/<(main|article)\b[\s\S]*?<\/\1>/i);
    if (main) scope = main[0];
    const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    let match;
    while ((match = pRe.exec(scope))) {
        const text = decodeEntities(match[1].replace(/<[^>]+>/g, ' '));
        if (text.length >= 40) return text.slice(0, MAX_DESCRIPTION_CHARS);
    }
    return '';
}

/**
 * Extract the project's real details from a page body.
 * Pure function — takes html + the URL it came from, returns the schema
 * shape. Empty strings / empty arrays mean "not found", never invented.
 */
function parseSiteHtml(html, baseUrl) {
    let base;
    try {
        base = new URL(baseUrl);
    } catch {
        base = { hostname: '', toString: () => baseUrl };
    }
    const host = base.hostname || '';
    const title = cleanTitle(getMeta(html, ['og:title', 'twitter:title']) ||
        (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] ||
        (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '', host);
    const description = getMeta(html, ['og:description', 'description', 'twitter:description'])
        .slice(0, MAX_DESCRIPTION_CHARS);
    const fullDescription = extractFullDescription(html);
    const images = extractImages(html, baseUrl).map(url => ({ url, caption: '' }));
    const technologies = extractTechnologies(html, host);
    const links = {
        live: baseUrl || '',
        netlify: /\.netlify\.app$/i.test(host) ? baseUrl : ''
    };
    return { title, description, fullDescription, images, technologies, links };
}

module.exports = {
    FETCH_TIMEOUT_MS,
    MAX_BODY_BYTES,
    USER_AGENT,
    isPrivateAddress,
    assertSafeUrl,
    fetchSiteHtml,
    parseSiteHtml,
    cleanTitle,
    extractImages,
    extractTechnologies
};
