import { hasCardGlyph } from './card-charset';
import emojiSet from '../emoji/emoji-16.0.0-1.json';

/** Mirrors Magento's CardEmoji (#37484): the emoji of the shared gift card emoji set become one image marker each. */
export const EMOJI_SET: {
  version: string,
  size: number,
  padding: number,
  columns: number,
  rows: number,
  sequences: Record<string, string>,
  cells: Record<string, [number, number] | null>
} = emojiSet as any;

/** A supplementary private-use character stands for a generated box. */
export const FALLBACK = '\u{F0000}';
export const IMAGE_ADVANCE = 1.2;
export const FALLBACK_ADVANCE = 0.5;

const LONGEST_SEQUENCE = 10;
const PRIVATE_USE = /[\uE000-\uF8FF]/g;

// Only the index's own keys match: inherited names such as `toString` are buyer text.
const markerOf = (sequence: string): string | undefined =>
  Object.hasOwn(EMOJI_SET.sequences, sequence) ? EMOJI_SET.sequences[sequence] : undefined;

export const isEmojiImage = (char: string): boolean => /^[\uE000-\uF8FF]$/.test(char);

/**
 * Replaces indexed emoji with their image markers and everything else the card fonts cannot print with a generated
 * box marker. The longest sequence wins at each position and a replacement is never scanned again.
 */
export function substituteCardText (text: string, family?: string): string {
  const chars = Array.from(text.replace(PRIVATE_USE, FALLBACK));
  let result = '';
  for (let i = 0; i < chars.length;) {
    let marker: string | undefined;
    let length = Math.min(LONGEST_SEQUENCE, chars.length - i);
    for (; length > 0; length--) {
      marker = markerOf(chars.slice(i, i + length).join(''));
      if (marker) break;
    }
    if (marker) {
      result += marker;
      i += length;
      continue;
    }
    const char = chars[i++];
    // A bare symbol the face lacks prints as its emoji form.
    const emoji = !hasCardGlyph(char, family) && markerOf(char + '\uFE0F');
    if (emoji) result += emoji;
    else if (char === '\u200D' || char === '\uFE0F') continue;
    else result += (char.codePointAt(0) as number) > 0xFFFF ? FALLBACK : char;
  }
  return result;
}

/** The text a field prints: names are trimmed once, here, and the message is kept as entered. */
export function prepareCardValue (name: string, value: string, family?: string): string {
  return substituteCardText(name === 'message' ? value : value.trim(), family);
}

let spellings: Map<string, string> | undefined;

/** The fully qualified spelling of an image marker, the longest sequence that maps to it. */
export function emojiSpelling (marker: string): string {
  if (!spellings) {
    spellings = new Map();
    for (const [sequence, image] of Object.entries(EMOJI_SET.sequences)) {
      const known = spellings.get(image);
      if (!known || Array.from(sequence).length > Array.from(known).length) spellings.set(image, sequence);
    }
  }
  return spellings.get(marker) || '';
}
