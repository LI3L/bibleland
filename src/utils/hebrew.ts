/**
 * Hebrew Utility Functions
 * Handles Nikkud (vowel marks) and cantillation marks for biblical text processing.
 */

// Range for Hebrew Nikkud and Cantillation marks: \u0591-\u05C7
export const NIKKUD_REGEX = /[\u0591-\u05C7]/g;

/**
 * Removes all nikkud and cantillation marks from a Hebrew string.
 */
export const stripNikkud = (text: string): string => {
  if (!text) return '';
  return text.replace(NIKKUD_REGEX, '');
};

/**
 * Escapes characters for use in a regular expression.
 */
const escapeRegex = (string: string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Creates a regex that matches a Hebrew word regardless of its nikkud.
 * Each letter of the input word is followed by an optional sequence of nikkud marks.
 */
export const createNikkudInsensitiveRegex = (word: string): RegExp => {
  const strippedWord = stripNikkud(word);
  const regexString = strippedWord
    .split('')
    .map(char => {
      // If the character is a space, we match one or more spaces (potentially with nikkud/marks nearby)
      if (char === ' ') return '\\s+';
      // Otherwise, match the character followed by any number of nikkud marks
      return `${escapeRegex(char)}[\\u0591-\\u05C7]*`;
    })
    .join('');
  
  // Use word boundaries if possible, but Hebrew boundaries can be tricky with nikkud.
  // We'll use a capture group for the entire match.
  return new RegExp(`(${regexString})`, 'g');
};
