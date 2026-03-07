/**
 * Context-aware content safety detection.
 * Only flags content that clearly describes ongoing physical violence,
 * immediate danger, or abuse. Does NOT flag emotional hurt, past arguments,
 * or normal relationship conflict.
 */

const DANGER_PHRASES = [
  /\b(physically?\s+(abus|hurt|assault|attack|beat|hit|harm))/i,
  /\b(beat(s|ing)?\s+me)\b/i,
  /\b(hits?\s+me)\b/i,
  /\b(punch(es|ed|ing)?\s+me)\b/i,
  /\b(slap(s|ped|ping)?\s+me)\b/i,
  /\b(chok(e|es|ed|ing)\s+me)\b/i,
  /\b(threaten(s|ed|ing)?\s+(to\s+)?(kill|hurt|harm))\b/i,
  /\b(domestic\s+(violence|abuse))\b/i,
  /\b(fear\s+for\s+my\s+(life|safety))\b/i,
  /\b(i('m|\s+am)\s+(afraid|scared)\s+(he|she|they)\s+(will|might|could)\s+(hurt|hit|kill|harm))\b/i,
  /\b(restraining\s+order)\b/i,
  /\b(call(ed|ing)?\s+the\s+police)\b/i,
  /\b(bruise[sd]?\s+(from|because|after))\b/i,
  /\b(weapon|knife|gun)\s+(at|on|against)\s+me\b/i,
];

export function detectUnsafeContent(...stories: (string | null | undefined)[]): boolean {
  const combined = stories.filter(Boolean).join(' ');
  return DANGER_PHRASES.some((regex) => regex.test(combined));
}
