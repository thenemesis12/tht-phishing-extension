(() => {
  const BANNER_ID = 'oltalama-tespit-banner';

  const escapeText = (s) => String(s);

  const renderBanner = (result) => {
    if (document.getElementById(BANNER_ID)) return;
    if (!document.documentElement) return;

    const isPhish = result.verdict === 'phishing';
    const bg = isPhish ? '#7f1d1d' : '#78350f';
    const border = isPhish ? '#dc2626' : '#d97706';
    const title = isPhish ? 'Oltalama riski tespit edildi' : 'Şüpheli sayfa';
    const intro = isPhish
      ? 'Bu sayfa gerçek bir hizmete ait olmayabilir. Şifre, kart bilgisi veya kişisel veri girmeyin.'
      : 'Bu sayfada bazı tutarsızlıklar var. Dikkatli olun.';

    const wrap = document.createElement('div');
    wrap.id = BANNER_ID;
    wrap.style.cssText =
      'all: initial; position: fixed; top: 0; left: 0; right: 0; z-index: 2147483647;' +
      'background: ' + bg + '; color: #fff; border-bottom: 3px solid ' + border + ';' +
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;" +
      'font-size: 14px; padding: 14px 20px; box-shadow: 0 6px 20px rgba(0,0,0,0.4);';

    const inner = document.createElement('div');
    inner.style.cssText = 'max-width: 980px; margin: 0 auto; display: flex; gap: 16px; align-items: flex-start;';

    const text = document.createElement('div');
    text.style.cssText = 'flex: 1; color: #fff;';

    const h = document.createElement('div');
    h.style.cssText = 'font-weight: 600; font-size: 15px; margin-bottom: 4px; color: #fff;';
    h.textContent = title;

    const p = document.createElement('div');
    p.style.cssText = 'line-height: 1.5; color: rgba(255,255,255,0.9);';
    p.textContent = intro;

    text.appendChild(h);
    text.appendChild(p);

    if (result.reasons && result.reasons.length) {
      const ul = document.createElement('ul');
      ul.style.cssText = 'margin: 10px 0 0 0; padding: 0 0 0 20px; color: rgba(255,255,255,0.85); font-size: 13px;';
      const limit = Math.min(result.reasons.length, 3);
      for (let i = 0; i < limit; i++) {
        const li = document.createElement('li');
        li.style.cssText = 'margin: 3px 0; color: rgba(255,255,255,0.85);';
        li.textContent = escapeText(result.reasons[i].message);
        ul.appendChild(li);
      }
      text.appendChild(ul);
    }

    const actions = document.createElement('div');
    actions.style.cssText = 'display: flex; flex-direction: column; gap: 8px;';

    const back = document.createElement('button');
    back.textContent = 'Geri dön';
    back.style.cssText =
      'all: unset; cursor: pointer; background: #fff; color: #111; padding: 9px 16px;' +
      'border-radius: 6px; font-weight: 600; font-size: 13px; text-align: center;' +
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;";
    back.addEventListener('click', () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.close();
      }
    });

    const dismiss = document.createElement('button');
    dismiss.textContent = 'Kapat';
    dismiss.style.cssText =
      'all: unset; cursor: pointer; background: transparent; color: #fff;' +
      'padding: 8px 14px; border: 1px solid rgba(255,255,255,0.5); border-radius: 6px;' +
      'font-size: 13px; text-align: center;' +
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;";
    dismiss.addEventListener('click', () => wrap.remove());

    actions.appendChild(back);
    actions.appendChild(dismiss);

    inner.appendChild(text);
    inner.appendChild(actions);
    wrap.appendChild(inner);

    document.documentElement.appendChild(wrap);
  };

  const insertWhenReady = (result) => {
    if (document.body || document.documentElement) {
      renderBanner(result);
      return;
    }
    document.addEventListener('DOMContentLoaded', () => renderBanner(result), { once: true });
  };

  chrome.runtime.sendMessage({ type: 'getCurrent' }, (result) => {
    if (chrome.runtime.lastError) return;
    if (!result) return;
    if (result.verdict === 'safe') return;
    insertWhenReady(result);
  });
})();
