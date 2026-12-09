// Polite HTTP fetching for the scraper: honours robots.txt, waits between
// requests to the same host, and caches responses on disk so re-runs don't
// hit the sites again.
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export const USER_AGENT =
  "LuxHomesPrivate/0.1 (personal, non-commercial listing map)";

const DEFAULT_DELAY_MS = 2000;
const MAX_RETRIES = 3;

export class HttpClient {
  /**
   * @param {object} opts
   * @param {string} opts.cacheDir  where fetched pages are cached
   * @param {number} opts.cacheTtlMs  how long a cached page counts as fresh
   */
  constructor({ cacheDir, cacheTtlMs }) {
    this.cacheDir = cacheDir;
    this.cacheTtlMs = cacheTtlMs;
    this.robots = new Map(); // origin -> { rules, delayMs }
    this.lastRequestAt = new Map(); // origin -> timestamp
    this.stats = { network: 0, cached: 0 };
  }

  async getText(url) {
    const cached = await this.#readCache(url);
    if (cached != null) {
      this.stats.cached++;
      return cached;
    }

    const { origin, pathname, search } = new URL(url);
    const robots = await this.#robotsFor(origin);
    if (!isAllowed(robots.rules, pathname + search)) {
      throw new Error(`robots.txt disallows ${url}`);
    }

    for (let attempt = 1; ; attempt++) {
      await this.#waitTurn(origin, robots.delayMs);
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
        redirect: "follow",
      });
      this.stats.network++;
      if (res.ok) {
        const text = await res.text();
        await this.#writeCache(url, text);
        return text;
      }
      // Back off on rate limiting / server errors; give up on anything else.
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= MAX_RETRIES) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const backoff = robots.delayMs * 2 ** attempt * 2;
      console.warn(`  HTTP ${res.status}, retrying in ${backoff / 1000}s`);
      await sleep(backoff);
    }
  }

  async #robotsFor(origin) {
    if (this.robots.has(origin)) return this.robots.get(origin);
    let entry = { rules: [], delayMs: DEFAULT_DELAY_MS };
    try {
      const res = await fetch(`${origin}/robots.txt`, {
        headers: { "User-Agent": USER_AGENT },
      });
      this.lastRequestAt.set(origin, Date.now());
      if (res.ok) {
        const parsed = parseRobots(await res.text());
        entry = {
          rules: parsed.rules,
          delayMs: Math.max(DEFAULT_DELAY_MS, (parsed.crawlDelay ?? 0) * 1000),
        };
      }
    } catch (err) {
      // If robots.txt can't be read we stop, rather than guessing.
      throw new Error(`Could not read ${origin}/robots.txt: ${err.message}`);
    }
    this.robots.set(origin, entry);
    return entry;
  }

  async #waitTurn(origin, delayMs) {
    const last = this.lastRequestAt.get(origin) ?? 0;
    const wait = last + delayMs - Date.now();
    if (wait > 0) await sleep(wait);
    this.lastRequestAt.set(origin, Date.now());
  }

  #cachePath(url) {
    const hash = createHash("sha1").update(url).digest("hex");
    return path.join(this.cacheDir, `${hash}.html`);
  }

  async #readCache(url) {
    const file = this.#cachePath(url);
    try {
      const info = await stat(file);
      if (Date.now() - info.mtimeMs > this.cacheTtlMs) return null;
      return await readFile(file, "utf-8");
    } catch {
      return null;
    }
  }

  async #writeCache(url, text) {
    await mkdir(this.cacheDir, { recursive: true });
    await writeFile(this.#cachePath(url), text);
  }
}

/**
 * Minimal robots.txt parser: collects the Allow/Disallow rules and
 * Crawl-delay of the `User-agent: *` group(s).
 */
export function parseRobots(text) {
  const rules = [];
  let crawlDelay = null;
  let groupAgents = [];
  let inRules = false;
  let applies = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      if (inRules) {
        groupAgents = [];
        inRules = false;
      }
      groupAgents.push(value.toLowerCase());
      applies = groupAgents.includes("*");
      continue;
    }
    inRules = true;
    if (!applies) continue;
    if ((key === "disallow" || key === "allow") && value) {
      rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n)) crawlDelay = n;
    }
  }
  return { rules, crawlDelay };
}

function patternToRegex(pattern) {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  // Patterns not starting with "/" (e.g. "*foo=") match anywhere.
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** Longest matching rule wins; Allow wins ties (Google's semantics). */
export function isAllowed(rules, pathAndQuery) {
  let best = null;
  for (const rule of rules) {
    if (!patternToRegex(rule.pattern).test(pathAndQuery)) continue;
    if (
      !best ||
      rule.pattern.length > best.pattern.length ||
      (rule.pattern.length === best.pattern.length && rule.allow)
    ) {
      best = rule;
    }
  }
  return !best || best.allow;
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
