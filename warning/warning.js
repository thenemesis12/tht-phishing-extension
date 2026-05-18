const params = new URLSearchParams(location.search);
const targetUrl = params.get('to') || '';

const urlText = document.getElementById('urlText');
const reasonsEl = document.getElementById('reasons');
const goBackBtn = document.getElementById('goBack');
const proceedBtn = document.getElementById('proceed');

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const renderReasons = (reasons) => {
  if (!reasons || !reasons.length) {
    reasonsEl.innerHTML = '';
    return;
  }
  const items = reasons.slice(0, 6).map(r =>
    '<li>' + escapeHtml(r.message) + '</li>'
  ).join('');
  reasonsEl.innerHTML = '<h3>Neden uyarıyoruz</h3><ul>' + items + '</ul>';
};

const init = async () => {
  urlText.textContent = targetUrl || '(bilinmiyor)';
  const tab = await chrome.tabs.getCurrent();
  if (tab && tab.id != null) {
    const data = await chrome.storage.session.get('tab:' + tab.id);
    const result = data['tab:' + tab.id];
    if (result && result.reasons) {
      renderReasons(result.reasons);
    }
  }
};

goBackBtn.addEventListener('click', async () => {
  if (history.length > 1) {
    history.back();
    return;
  }
  const tab = await chrome.tabs.getCurrent();
  if (tab && tab.id != null) {
    chrome.tabs.remove(tab.id);
  }
});

proceedBtn.addEventListener('click', async () => {
  if (!targetUrl) return;
  let host;
  try {
    host = new URL(targetUrl).hostname.toLowerCase();
  } catch (e) {
    return;
  }
  const tab = await chrome.tabs.getCurrent();
  await chrome.runtime.sendMessage({
    type: 'bypass',
    host,
    proceedUrl: targetUrl,
    tabId: tab?.id
  });
});

init();
