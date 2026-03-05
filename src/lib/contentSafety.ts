const SAFETY_KEYWORDS = [
  'hit', 'hurt', 'abuse', 'violent', 'scared', 'unsafe',
  'assault', 'harming', 'beating', 'threatening',
];

export function detectUnsafeContent(...stories: (string | null | undefined)[]): boolean {
  const combined = stories.filter(Boolean).join(' ').toLowerCase();
  return SAFETY_KEYWORDS.some((kw) => {
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    return regex.test(combined);
  });
}
