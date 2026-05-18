const WHITELIST = 'whitelist';
const CACHE = 'analysisCache';
const CACHE_TTL = 60 * 60 * 1000;
const BYPASS = 'sessionBypass';

export const getWhitelist = async () => {
  const data = await chrome.storage.local.get(WHITELIST);
  return data[WHITELIST] || [];
};

export const isWhitelisted = async (host) => {
  const list = await getWhitelist();
  return list.includes(host);
};

export const addWhitelist = async (host) => {
  const list = await getWhitelist();
  if (list.includes(host)) return list;
  list.push(host);
  await chrome.storage.local.set({ [WHITELIST]: list });
  return list;
};

export const removeWhitelist = async (host) => {
  const list = await getWhitelist();
  const next = list.filter(h => h !== host);
  await chrome.storage.local.set({ [WHITELIST]: next });
  return next;
};

export const cachePut = async (host, result) => {
  const data = await chrome.storage.local.get(CACHE);
  const cache = data[CACHE] || {};
  cache[host] = { result, expires: Date.now() + CACHE_TTL };
  await chrome.storage.local.set({ [CACHE]: cache });
};

export const cacheGet = async (host) => {
  const data = await chrome.storage.local.get(CACHE);
  const cache = data[CACHE] || {};
  const hit = cache[host];
  if (!hit) return null;
  if (hit.expires < Date.now()) return null;
  return hit.result;
};

export const isBypassed = async (host) => {
  const data = await chrome.storage.session.get(BYPASS);
  const list = data[BYPASS] || [];
  return list.includes(host);
};

export const addBypass = async (host) => {
  const data = await chrome.storage.session.get(BYPASS);
  const list = data[BYPASS] || [];
  if (!list.includes(host)) {
    list.push(host);
    await chrome.storage.session.set({ [BYPASS]: list });
  }
  return list;
};

export const setTabResult = async (tabId, result) => {
  if (result === null) {
    await chrome.storage.session.remove('tab:' + tabId);
    return;
  }
  await chrome.storage.session.set({ ['tab:' + tabId]: result });
};

export const getTabResult = async (tabId) => {
  const data = await chrome.storage.session.get('tab:' + tabId);
  return data['tab:' + tabId] || null;
};
