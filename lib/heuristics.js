import { brands, safeDomains, suspiciousTlds, registrableDomain, secondLevel } from './brands.js';

const editDistance = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const m = a.length, n = b.length;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        curr[j] = prev[j - 1];
      } else {
        curr[j] = 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
      }
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
};

const shannon = (s) => {
  const counts = {};
  for (const c of s) counts[c] = (counts[c] ?? 0) + 1;
  const len = s.length;
  let h = 0;
  for (const k in counts) {
    const p = counts[k] / len;
    h -= p * Math.log2(p);
  }
  return h;
};

const ipv4Pattern = /^\d{1,3}(\.\d{1,3}){3}$/;

export const analyze = (url) => {
  const host = url.hostname.toLowerCase();
  const reg = registrableDomain(host);
  const sld = secondLevel(host);
  const reasons = [];

  if (safeDomains.has(reg)) return reasons;

  if (host.startsWith('xn--') || host.includes('.xn--')) {
    reasons.push({
      code: 'idn',
      message: 'Adres Unicode harf taklidi içeriyor olabilir',
      points: 40
    });
  }

  if (ipv4Pattern.test(host)) {
    reasons.push({
      code: 'ip-host',
      message: 'Site adresi yerine IP numarası kullanılmış',
      points: 35
    });
  }

  if (url.username || url.password) {
    reasons.push({
      code: 'userinfo',
      message: 'URL içinde kullanıcı bilgisi var, klasik yönlendirme hilesi',
      points: 30
    });
  }

  if (url.port && url.port !== '80' && url.port !== '443') {
    reasons.push({
      code: 'port',
      message: 'Olağandışı port kullanılmış (' + url.port + ')',
      points: 20
    });
  }

  const tld = host.split('.').pop();
  if (suspiciousTlds.has(tld)) {
    reasons.push({
      code: 'tld',
      message: '.' + tld + ' uzantısı sahte sitelerde sık görülür',
      points: 15
    });
  }

  const labels = host.split('.').length;
  if (labels >= 5) {
    reasons.push({
      code: 'subdomains',
      message: 'Çok fazla alt alan adı kullanılmış',
      points: 15
    });
  }

  if (url.protocol !== 'https:') {
    reasons.push({
      code: 'http',
      message: 'Bağlantı şifreli değil (HTTPS yok)',
      points: 25
    });
  }

  if (url.href.length > 120) {
    reasons.push({
      code: 'length',
      message: 'URL alışılmadık derecede uzun',
      points: 10
    });
  }

  const dashes = (sld.match(/-/g) || []).length;
  if (dashes >= 3) {
    reasons.push({
      code: 'dashes',
      message: 'Alan adında çok fazla tire var',
      points: 10
    });
  }

  if (sld.length >= 7 && shannon(sld) > 3.6) {
    reasons.push({
      code: 'random',
      message: 'Alan adı rastgele harflerden oluşmuş gibi',
      points: 15
    });
  }

  let matched = null;
  for (const brand of brands) {
    if (sld === brand) continue;
    if (reg.includes(brand)) {
      matched = null;
      break;
    }
    const d = editDistance(sld, brand);
    if (d > 0 && d <= 2 && Math.abs(sld.length - brand.length) <= 2 && brand.length >= 5) {
      matched = brand;
      break;
    }
  }
  if (matched) {
    reasons.push({
      code: 'lookalike',
      message: 'Alan adı "' + matched + '" markasının yazımına çok benziyor',
      points: 50
    });
  }

  const pathLower = url.pathname.toLowerCase();
  for (const brand of brands) {
    if (reg.includes(brand)) continue;
    if (brand.length < 5) continue;
    if (pathLower.includes('/' + brand) || pathLower.includes(brand + '/')) {
      reasons.push({
        code: 'brand-in-path',
        message: '"' + brand + '" markası farklı bir alanın altında geçiyor',
        points: 15
      });
      break;
    }
  }

  return reasons;
};
