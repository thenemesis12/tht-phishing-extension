const PHISHING_AT = 70;
const SUSPICIOUS_AT = 40;

export const verdictFromScore = (score) => {
  if (score >= PHISHING_AT) return 'phishing';
  if (score >= SUSPICIOUS_AT) return 'suspicious';
  return 'safe';
};

export const buildResult = (url, reasons) => {
  let score = 0;
  for (const r of reasons) score += r.points;
  return {
    url: url.href,
    host: url.hostname.toLowerCase(),
    score,
    verdict: verdictFromScore(score),
    reasons,
    checkedAt: Date.now()
  };
};
