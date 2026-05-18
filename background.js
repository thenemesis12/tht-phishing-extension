import { analyze } from './lib/heuristics.js';
import { checkBlocklist, ensureFeed } from './lib/phishtank.js';
import { buildResult } from './lib/score.js';
import {
  addBypass,
  addWhitelist,
  cacheGet,
  cachePut,
  getTabResult,
  isBypassed,
  isWhitelisted,
  removeWhitelist,
  setTabResult
} from './lib/storage.js';

const WARNING_PAGE = 'warning/warning.html';

const analyzeUrl = async (raw) => {
  let url;
  try {
    url = new URL(raw);
  } catch (e) {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  const host = url.hostname.toLowerCase();

  if (await isWhitelisted(host) || await isBypassed(host)) {
    return buildResult(url, []);
  }

  const cached = await cacheGet(host);
  if (cached) return cached;

  const reasons = analyze(url);

  if (await checkBlocklist(url)) {
    reasons.unshift({
      code: 'blocklist',
      message: 'Bu adres bilinen oltalama listesinde geçiyor',
      points: 100
    });
  }

  const result = buildResult(url, reasons);
  await cachePut(host, result);
  return result;
};

const applyBadge = (tabId, verdict) => {
  if (verdict === 'phishing') {
    chrome.action.setBadgeText({ tabId, text: '!' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#dc2626' });
  } else if (verdict === 'suspicious') {
    chrome.action.setBadgeText({ tabId, text: '!' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#d97706' });
  } else {
    chrome.action.setBadgeText({ tabId, text: '' });
  }
};

chrome.runtime.onInstalled.addListener(() => {
  ensureFeed();
});

chrome.runtime.onStartup.addListener(() => {
  ensureFeed();
});

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const result = await analyzeUrl(details.url);
  if (!result) {
    await setTabResult(details.tabId, null);
    applyBadge(details.tabId, 'safe');
    return;
  }
  await setTabResult(details.tabId, result);
  applyBadge(details.tabId, result.verdict);

  if (result.verdict === 'phishing') {
    const target = chrome.runtime.getURL(WARNING_PAGE) + '?to=' + encodeURIComponent(details.url);
    try {
      await chrome.tabs.update(details.tabId, { url: target });
    } catch (e) {}
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  setTabResult(tabId, null);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'getCurrent') {
    const tabId = msg.tabId ?? sender.tab?.id;
    if (tabId == null) {
      sendResponse(null);
      return false;
    }
    getTabResult(tabId).then(sendResponse);
    return true;
  }

  if (msg.type === 'analyzeTab') {
    (async () => {
      const tabId = msg.tabId;
      const tab = await chrome.tabs.get(tabId);
      if (!tab.url) {
        sendResponse(null);
        return;
      }
      const result = await analyzeUrl(tab.url);
      if (result) {
        await setTabResult(tabId, result);
        applyBadge(tabId, result.verdict);
      }
      sendResponse(result);
    })();
    return true;
  }

  if (msg.type === 'addWhitelist') {
    (async () => {
      await addWhitelist(msg.host);
      if (msg.tabId != null) {
        const tab = await chrome.tabs.get(msg.tabId);
        if (tab.url) {
          const fresh = await analyzeUrl(tab.url);
          if (fresh) {
            await setTabResult(msg.tabId, fresh);
            applyBadge(msg.tabId, fresh.verdict);
          }
        }
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === 'bypass') {
    (async () => {
      await addBypass(msg.host);
      if (msg.tabId != null && msg.proceedUrl) {
        await setTabResult(msg.tabId, null);
        applyBadge(msg.tabId, 'safe');
        try {
          await chrome.tabs.update(msg.tabId, { url: msg.proceedUrl });
        } catch (e) {}
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === 'removeWhitelist') {
    (async () => {
      await removeWhitelist(msg.host);
      if (msg.tabId != null) {
        const tab = await chrome.tabs.get(msg.tabId);
        if (tab.url) {
          const fresh = await analyzeUrl(tab.url);
          if (fresh) {
            await setTabResult(msg.tabId, fresh);
            applyBadge(msg.tabId, fresh.verdict);
          }
        }
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  return false;
});
