import type { TFunction } from 'i18next';

/** zxcvbn explains itself in English only; these are all its warnings. */
const WARNING_KEYS = {
  'Straight rows of keys are easy to guess': 'straightRow',
  'Short keyboard patterns are easy to guess': 'keyboardPattern',
  'Repeats like "aaa" are easy to guess': 'repeatedCharacter',
  'Repeats like "abcabcabc" are only slightly harder to guess than "abc"': 'repeatedPattern',
  'Sequences like abc or 6543 are easy to guess': 'sequence',
  'Recent years are easy to guess': 'recentYear',
  'Dates are often easy to guess': 'date',
  'This is a top-10 common password': 'top10',
  'This is a top-100 common password': 'top100',
  'This is a very common password': 'common',
  'This is similar to a commonly used password': 'similarToCommon',
  'A word by itself is easy to guess': 'singleWord',
  'Names and surnames by themselves are easy to guess': 'singleName',
  'Common names and surnames are easy to guess': 'commonName',
} as const;

/** The translated form of a zxcvbn warning, or the original if it is unknown. */
export function describePasswordWarning(warning: string, t: TFunction): string {
  const key = WARNING_KEYS[warning as keyof typeof WARNING_KEYS];
  return key ? t(`password.warning.${key}`) : warning;
}
