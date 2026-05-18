export const brands = [
  'paypal', 'google', 'microsoft', 'apple', 'amazon', 'facebook',
  'instagram', 'twitter', 'linkedin', 'netflix', 'github', 'dropbox',
  'whatsapp', 'telegram', 'discord', 'spotify', 'youtube', 'tiktok',
  'binance', 'coinbase',
  'garanti', 'garantibbva', 'akbank', 'ziraat', 'isbank', 'isbankasi',
  'yapikredi', 'halkbank', 'vakifbank', 'denizbank', 'qnbfinansbank',
  'ingbank', 'teb', 'sekerbank',
  'hepsiburada', 'trendyol', 'n11', 'gittigidiyor', 'sahibinden',
  'getir', 'yemeksepeti', 'epttavm',
  'turkcell', 'vodafone', 'turktelekom', 'ttnet',
  'ptt', 'turkiye', 'edevlet'
];

export const safeDomains = new Set([
  'paypal.com', 'google.com', 'google.com.tr', 'microsoft.com', 'apple.com',
  'amazon.com', 'amazon.com.tr', 'facebook.com', 'instagram.com', 'twitter.com',
  'x.com', 'linkedin.com', 'netflix.com', 'github.com', 'dropbox.com',
  'whatsapp.com', 'telegram.org', 'discord.com', 'spotify.com',
  'youtube.com', 'tiktok.com', 'binance.com', 'coinbase.com',
  'garanti.com.tr', 'garantibbva.com.tr', 'akbank.com',
  'ziraatbank.com.tr', 'isbank.com.tr', 'yapikredi.com.tr',
  'halkbank.com.tr', 'vakifbank.com.tr', 'denizbank.com',
  'qnbfinansbank.com', 'ingbank.com.tr', 'teb.com.tr', 'sekerbank.com.tr',
  'hepsiburada.com', 'trendyol.com', 'n11.com', 'gittigidiyor.com',
  'sahibinden.com', 'getir.com', 'yemeksepeti.com', 'epttavm.com',
  'turkcell.com.tr', 'vodafone.com.tr', 'turktelekom.com.tr', 'ttnet.com.tr',
  'ptt.gov.tr', 'turkiye.gov.tr'
]);

export const suspiciousTlds = new Set([
  'tk', 'ml', 'gq', 'cf', 'ga', 'zip', 'mov', 'top', 'xyz', 'click',
  'link', 'work', 'rest', 'bid', 'loan', 'win', 'review', 'country',
  'cricket', 'science', 'party', 'gdn', 'racing', 'date', 'faith',
  'accountant', 'download', 'stream', 'pw', 'cam', 'fit'
]);

const compoundTlds = ['com.tr', 'org.tr', 'net.tr', 'gov.tr', 'edu.tr', 'co.uk', 'org.uk', 'co.in', 'com.au'];

export const registrableDomain = (host) => {
  const parts = host.split('.');
  if (parts.length < 2) return host;
  const tail2 = parts.slice(-2).join('.');
  if (compoundTlds.includes(tail2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return tail2;
};

export const secondLevel = (host) => {
  const reg = registrableDomain(host);
  return reg.split('.')[0] ?? '';
};
