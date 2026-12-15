// حساب نقاط الـATS حتمياً (Deterministic) بدون الاعتماد على LLM في العدّ أو القياس

export interface DeterministicATS {
  score: number;
  keywordMatchPct: number | null;
  matchedKeywords: string[];
  missingKeywords: string[];
  actionVerbPct: number;
  quantifiedPct: number;
  bulletCount: number;
  wordCount: number;
  estimatedPages: number;
  sectionsFound: string[];
  issues: string[];
}

const ACTION_VERBS = new Set([
  "accelerated", "achieved", "architected", "automated", "built", "conducted", "constructed",
  "coordinated", "created", "cut", "decreased", "delivered", "deployed", "designed", "developed",
  "directed", "engineered", "enhanced", "established", "evaluated", "executed", "expanded",
  "generated", "implemented", "improved", "increased", "integrated", "launched", "led",
  "managed", "migrated", "modeled", "monitored", "optimized", "orchestrated", "owned",
  "performed", "pioneered", "predicted", "processed", "produced", "published", "reduced",
  "refactored", "researched", "resolved", "scaled", "shipped", "simplified", "spearheaded",
  "streamlined", "structured", "supervised", "tested", "trained", "transformed", "tuned",
]);

const SECTION_PATTERNS: { name: string; re: RegExp }[] = [
  { name: "Summary", re: /\b(summary|profile|objective|about)\b/i },
  { name: "Experience", re: /\b(experience|employment|work history)\b/i },
  { name: "Education", re: /\b(education|university|academic|b\.?sc|bachelor)\b/i },
  { name: "Skills", re: /\b(skills|technologies|tech stack|competencies)\b/i },
  { name: "Projects", re: /\b(projects|portfolio)\b/i },
];

const METRIC_RE = /\d+(?:\.\d+)?%|\$\d[\d,.]*|\d+\+|\b\d+x\b|\b\d{2,}\b/i;

export function extractBullets(cvText: string): string[] {
  const lines = cvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const explicit = lines
    .filter((l) => /^[-•*▪◦]\s+/.test(l))
    .map((l) => l.replace(/^[-•*▪◦]\s+/, "").trim());
  if (explicit.length >= 2) return explicit;

  // fallback: جمل طويلة تشبه نقاط الخبرة لو المستخدم لصق نص بدون علامات ترقيم
  return lines.filter(
    (l) => l.length > 28 && l.length < 260 && !SECTION_PATTERNS.some((s) => s.re.test(l) && l.split(/\s+/).length <= 4)
  );
}

export function scoreATS(cvText: string, jdKeywords: string[] = []): DeterministicATS {
  const clean = cvText.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const estimatedPages = Math.max(1, Math.round((words / 480) * 10) / 10);

  const bullets = extractBullets(clean);
  const bulletCount = bullets.length;

  let actionHits = 0;
  let quantHits = 0;
  let longBullets = 0;

  for (const b of bullets) {
    const firstWord = b
      .toLowerCase()
      .replace(/^[^a-z]+/, "")
      .split(/\s+/)[0];
    if (firstWord && ACTION_VERBS.has(firstWord)) actionHits += 1;
    if (METRIC_RE.test(b)) quantHits += 1;
    if (b.split(/\s+/).length > 34) longBullets += 1;
  }

  const actionVerbPct = bulletCount > 0 ? Math.round((actionHits / bulletCount) * 100) : 0;
  const quantifiedPct = bulletCount > 0 ? Math.round((quantHits / bulletCount) * 100) : 0;

  const sectionsFound = SECTION_PATTERNS.filter((s) => s.re.test(clean)).map((s) => s.name);

  const cleanKeywords = Array.from(new Set(jdKeywords.map((k) => k.trim()).filter(Boolean)));
  const lowerCv = clean.toLowerCase();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of cleanKeywords) {
    if (lowerCv.includes(kw.toLowerCase())) matchedKeywords.push(kw);
    else missingKeywords.push(kw);
  }

  const keywordMatchPct =
    cleanKeywords.length > 0 ? Math.round((matchedKeywords.length / cleanKeywords.length) * 100) : null;

  // معادلة النقاط (0..100)
  const sectionScore = Math.min(25, sectionsFound.length * 5);
  const verbScore = Math.round((actionVerbPct / 100) * 20);
  const quantScore = Math.round((quantifiedPct / 100) * 25);
  const lengthScore =
    words >= 180 && words <= 850 ? 15 : words >= 100 && words <= 1150 ? 10 : 4;
  const kwScore = keywordMatchPct !== null ? Math.round((keywordMatchPct / 100) * 15) : bulletCount >= 4 ? 12 : 6;

  const score = Math.max(0, Math.min(100, sectionScore + verbScore + quantScore + lengthScore + kwScore));

  const issues: string[] = [];
  if (sectionsFound.length < 4) issues.push(`Only ${sectionsFound.length}/5 standard CV sections detected.`);
  if (bulletCount < 3) issues.push("Very few bullet points found; use '-' or '•' bullets for ATS readability.");
  if (actionVerbPct < 60 && bulletCount > 0) issues.push(`Only ${actionVerbPct}% of bullets start with a strong action verb.`);
  if (quantifiedPct < 50 && bulletCount > 0) issues.push(`Only ${quantifiedPct}% of bullets include measurable metrics (%, numbers, scale).`);
  if (longBullets > 0) issues.push(`${longBullets} bullet(s) exceed 34 words — keep bullets crisp (1–2 lines).`);
  if (words < 140) issues.push("CV text is very brief; add concrete project outcomes and tech stack.");
  if (missingKeywords.length > 0) issues.push(`Missing ${missingKeywords.length} JD keyword(s): ${missingKeywords.slice(0, 6).join(", ")}.`);

  return {
    score,
    keywordMatchPct,
    matchedKeywords,
    missingKeywords,
    actionVerbPct,
    quantifiedPct,
    bulletCount,
    wordCount: words,
    estimatedPages,
    sectionsFound,
    issues,
  };
}
