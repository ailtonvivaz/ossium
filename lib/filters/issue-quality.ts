/**
 * Issue Quality / Spam Detection Filter
 * 
 * This is a pure, isolated filter that runs between GitHub data and Ossium's display layer.
 * It does NOT modify any existing behavior, storage, or other API routes unless explicitly called.
 * 
 * Goal: Give a quick, transparent signal on whether an issue looks like legitimate OSS work
 * or promotional/spam content.
 */

export interface IssueQualityInput {
  title: string;
  body?: string | null;
  labels?: Array<{ name: string }>;
  comments?: number;
  user?: { login?: string };
  created_at?: string;
}

export interface IssueQualityResult {
  /** 0-100. Higher = more likely to be a legitimate, useful issue. */
  legitScore: number;
  /** Human readable label */
  label: 'Likely Spam' | 'Possible Spam' | 'Uncertain' | 'Likely Legit' | 'Legit';
  /** 0-100 confidence in the assessment */
  confidence: number;
  /** Short list of signals that influenced the score (for debugging / transparency) */
  signals: string[];
  /** Raw spam score (internal, 0-100). Higher = more spammy. */
  spamScore: number;
}

const SPAM_KEYWORDS = [
  'hire me', 'looking for work', 'open to work', 'my project', 'check out my',
  'please star', 'star my repo', 'follow me', 'follow for follow',
  'crypto', 'airdrop', 'nft', 'earn money', 'make money', 'passive income',
  'click here', 'limited time', 'special offer', 'join now', 'telegram',
  'discord server', 'my portfolio', 'freelance', 'dm me', 'contact me for',
  'sponsorship', 'sponsor me', 'donate', 'support my work',
  'new project', 'launching soon', 'beta test', 'giveaway',
];

const LEGIT_LABELS = [
  'good first issue', 'help wanted', 'bug', 'enhancement', 'documentation',
  'feature', 'beginner friendly', 'hacktoberfest', 'up for grabs',
  'easy', 'medium', 'hard', 'first-timers-only',
];

const SUSPICIOUS_PATTERNS = [
  /[!]{3,}/,           // Lots of exclamation marks
  /[?]{3,}/,           // Lots of question marks
  /(.)\1{4,}/,         // Repeated characters like "aaaaa"
  /https?:\/\/\S+.*https?:\/\/\S+.*https?:\/\/\S+/i, // 3+ links
];

/**
 * Analyzes a GitHub issue and returns a quality / spam assessment.
 * This function is pure and has no side effects.
 */
export function analyzeIssueQuality(issue: IssueQualityInput): IssueQualityResult {
  const title = (issue.title || '').trim();
  const body = (issue.body || '').trim();
  const labels = (issue.labels || []).map(l => (l.name || '').toLowerCase());
  const comments = issue.comments ?? 0;
  const author = (issue.user?.login || '').toLowerCase();

  let spamScore = 0;
  const signals: string[] = [];

  // === TITLE ANALYSIS ===
  if (title.length < 12) {
    spamScore += 18;
    signals.push('Very short title');
  }
  if (title.length > 140) {
    spamScore += 12;
    signals.push('Unusually long title');
  }

  // Excessive emoji
  const emojiCount = (title.match(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu) || []).length;
  if (emojiCount >= 4) {
    spamScore += 22;
    signals.push('Heavy emoji usage in title');
  } else if (emojiCount >= 2) {
    spamScore += 8;
  }

  // All caps title (shouting)
  if (title.length > 15 && title === title.toUpperCase()) {
    spamScore += 15;
    signals.push('Title is all caps');
  }

  // Spam keywords in title
  const titleLower = title.toLowerCase();
  for (const kw of SPAM_KEYWORDS) {
    if (titleLower.includes(kw)) {
      spamScore += 25;
      signals.push(`Spam keyword in title: "${kw}"`);
      break;
    }
  }

  // === BODY ANALYSIS ===
  if (!body || body.length < 30) {
    spamScore += 20;
    signals.push('Missing or very short description');
  } else if (body.length > 2000) {
    spamScore += 8; // Very long posts can be promotional
  }

  // Multiple links
  const urlMatches = body.match(/https?:\/\/[^\s)]+/g) || [];
  if (urlMatches.length >= 3) {
    spamScore += 18;
    signals.push('Contains multiple external links');
  }

  // Suspicious patterns
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(body) || pattern.test(title)) {
      spamScore += 14;
      signals.push('Contains repetitive or spammy patterns');
      break;
    }
  }

  // Promotional language in body
  const bodyLower = body.toLowerCase();
  let promoHits = 0;
  for (const kw of SPAM_KEYWORDS) {
    if (bodyLower.includes(kw)) promoHits++;
  }
  if (promoHits >= 2) {
    spamScore += 20;
    signals.push('Multiple promotional phrases detected');
  } else if (promoHits === 1) {
    spamScore += 10;
  }

  // === LABELS (strong legit signal) ===
  const hasLegitLabel = labels.some(label =>
    LEGIT_LABELS.some(legit => label.includes(legit) || label === legit)
  );

  if (hasLegitLabel) {
    spamScore -= 28;
    signals.push('Has standard maintainer labels (good first issue / help wanted / etc)');
  }

  // === AUTHOR SIGNALS ===
  if (author.includes('bot') || author.includes('official') || /^[a-z]+\d{4,}$/.test(author)) {
    // Generic bot-like or auto-generated usernames
    spamScore += 10;
    signals.push('Suspicious author username pattern');
  }

  // === ENGAGEMENT ===
  // Very new issue with zero engagement can be suspicious, but not strongly.
  // We don't penalize new legitimate issues too hard.
  if (comments === 0) {
    spamScore += 6;
  } else if (comments >= 5) {
    spamScore -= 10;
    signals.push('Good community engagement');
  }

  // Clamp score
  spamScore = Math.max(0, Math.min(100, spamScore));

  const legitScore = Math.max(0, Math.min(100, Math.round(100 - spamScore)));

  // Determine label + confidence
  let label: IssueQualityResult['label'];
  let confidence: number;

  if (legitScore >= 82) {
    label = 'Legit';
    confidence = Math.min(95, 70 + Math.floor((legitScore - 82) / 2));
  } else if (legitScore >= 65) {
    label = 'Likely Legit';
    confidence = 65 + Math.floor((legitScore - 65) / 2);
  } else if (legitScore >= 42) {
    label = 'Uncertain';
    confidence = 55;
  } else if (legitScore >= 25) {
    label = 'Possible Spam';
    confidence = 60 + Math.floor((40 - legitScore) / 2);
  } else {
    label = 'Likely Spam';
    confidence = 75 + Math.floor((25 - legitScore) / 2);
  }

  // Clean up signals (limit to most relevant)
  const finalSignals = signals.slice(0, 4);

  return {
    legitScore,
    label,
    confidence: Math.min(98, Math.max(35, confidence)),
    signals: finalSignals,
    spamScore,
  };
}
