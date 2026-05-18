const FEED_URL = 'https://openphish.com/feed.txt';
const FEED_KEY = 'openphishFeed';
const REFRESH_AFTER = 12 * 60 * 60 * 1000;

const staticBadHosts = new Set([
]);

const staticBadUrls = new Set([
]);

let memCache = null;

const fetchFeed = async () => {
  const res = await fetch(FEED_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error('OpenPhish ' + res.status);
  const text = await res.text();
  const hosts = new Set();
  const urls = new Set();
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    try {
      const u = new URL(t);
      hosts.add(u.hostname.toLowerCase());
      urls.add(t.toLowerCase());
    } catch (e) {}
  }
  return {
    hosts: Array.from(hosts),
    urls: Array.from(urls),
    fetchedAt: Date.now()
  };
};

const withSets = (feed) => ({
  ...feed,
  hostSet: new Set(feed.hosts),
  urlSet: new Set(feed.urls)
});

const loadStored = async () => {
  const data = await chrome.storage.local.get(FEED_KEY);
  return data[FEED_KEY] || null;
};

export const ensureFeed = async () => {
  if (memCache && Date.now() - memCache.fetchedAt < REFRESH_AFTER) {
    return memCache;
  }

  const stored = await loadStored();
  if (stored && Date.now() - stored.fetchedAt < REFRESH_AFTER) {
    memCache = withSets(stored);
    return memCache;
  }

  try {
    const fresh = await fetchFeed();
    await chrome.storage.local.set({ [FEED_KEY]: fresh });
    memCache = withSets(fresh);
    return memCache;
  } catch (e) {
    if (stored) {
      memCache = withSets(stored);
      return memCache;
    }
    return null;
  }
};

export const feedStatus = async () => {
  const stored = await loadStored();
  if (!stored) return { loaded: false, count: 0, fetchedAt: 0 };
  return {
    loaded: true,
    count: stored.hosts.length,
    fetchedAt: stored.fetchedAt
  };
};

export const checkBlocklist = async (url) => {
  const host = url.hostname.toLowerCase();
  if (staticBadHosts.has(host)) return true;
  if (staticBadUrls.has(url.href.toLowerCase())) return true;

  const feed = await ensureFeed();
  if (!feed) return false;
  if (feed.hostSet.has(host)) return true;
  if (feed.urlSet.has(url.href.toLowerCase())) return true;
  return false;
};
