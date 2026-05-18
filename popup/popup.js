const root = document.getElementById('root');

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const titles = {
  safe: { title: 'Şüpheli bir şey yok', sub: 'Bu sayfada oltalama işareti bulamadık.' },
  suspicious: { title: 'Şüpheli sayfa', sub: 'Bazı tutarsızlıklar var, dikkatli olun.' },
  phishing: { title: 'Oltalama riski', sub: 'Bu sayfa sahte olabilir, bilgi girmeyin.' }
};

const renderEmpty = (text) => {
  root.innerHTML = '<div class="placeholder">' + escapeHtml(text) + '</div>';
};

const render = (state) => {
  const { result, host, whitelisted } = state;

  if (!result) {
    renderEmpty('Bu sekme analiz edilemiyor. Adres geçerli bir web sayfası olmalı.');
    return;
  }

  const verdict = whitelisted ? 'safe' : result.verdict;
  const meta = whitelisted
    ? { title: 'Beyaz listede', sub: 'Bu adresi siz güvenli olarak işaretlediniz.' }
    : titles[verdict];

  let reasonsHtml;
  if (!result.reasons.length) {
    reasonsHtml = '<div class="empty-reasons">Bu sayfada şüpheli işaret bulunmadı.</div>';
  } else {
    const items = result.reasons.map(r =>
      '<li><span>' + escapeHtml(r.message) + '</span><span class="points">+' + r.points + '</span></li>'
    ).join('');
    reasonsHtml = '<ul>' + items + '</ul>';
  }

  let actionsHtml;
  if (whitelisted) {
    actionsHtml = '<button data-action="unwhitelist">Beyaz listeden çıkar</button>';
  } else if (result.verdict === 'safe') {
    actionsHtml = '<button data-action="recheck">Tekrar denetle</button>';
  } else {
    actionsHtml =
      '<button class="primary" data-action="whitelist">Güvenli say</button>' +
      '<button data-action="recheck">Tekrar denetle</button>';
  }

  root.innerHTML =
    '<div class="card ' + verdict + '">' +
      '<div class="dot ' + verdict + '"></div>' +
      '<div>' +
        '<div class="card-title">' + escapeHtml(meta.title) + '</div>' +
        '<div class="card-sub">' + escapeHtml(meta.sub) + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="host">' + escapeHtml(host) + '</div>' +
    '<div class="reasons">' +
      '<div class="reasons-head">' +
        '<h3>Tespitler</h3>' +
        '<span class="score-tag">toplam ' + result.score + '</span>' +
      '</div>' +
      reasonsHtml +
    '</div>' +
    '<div class="actions">' + actionsHtml + '</div>';
};

const loadState = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id || !tab.url) {
    renderEmpty('Aktif sekme bulunamadı.');
    return null;
  }

  let parsed;
  try {
    parsed = new URL(tab.url);
  } catch (e) {
    renderEmpty('Bu sayfa analiz edilemiyor.');
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    renderEmpty('Bu tür sayfalar analiz edilmiyor.');
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const result = await chrome.runtime.sendMessage({ type: 'analyzeTab', tabId: tab.id });
  const data = await chrome.storage.local.get('whitelist');
  const list = data.whitelist || [];

  return {
    tabId: tab.id,
    host,
    result,
    whitelisted: list.includes(host)
  };
};

const refresh = async () => {
  const state = await loadState();
  if (!state) return null;
  render(state);
  return state;
};

let currentState = null;

const init = async () => {
  currentState = await refresh();

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || !currentState) return;
    const action = btn.dataset.action;

    if (action === 'whitelist') {
      await chrome.runtime.sendMessage({
        type: 'addWhitelist',
        host: currentState.host,
        tabId: currentState.tabId
      });
    } else if (action === 'unwhitelist') {
      await chrome.runtime.sendMessage({
        type: 'removeWhitelist',
        host: currentState.host,
        tabId: currentState.tabId
      });
    } else if (action !== 'recheck') {
      return;
    }

    currentState = await refresh();
  });
};

init();
