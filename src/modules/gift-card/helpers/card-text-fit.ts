import { PreviewField } from './amasty-contract';
import { FALLBACK, FALLBACK_ADVANCE, IMAGE_ADVANCE, isEmojiImage } from './card-emoji';

/** Mirrors Magento's CardTextFitter and CardFormat handler (#37352 storefront contract). */
export const CARD_FORMAT = 'budsies-3x2-v1';
export const PETSIES_CARD_FORMAT = 'petsies-3x2-v1';

const SCALE = 580 / 1200;

/** Whether an image exported with this format is drawn by the card format's rules. */
export function usesCardFormat (format?: string): boolean {
  return format === CARD_FORMAT || format === PETSIES_CARD_FORMAT;
}

/** The Petsies format has straight text, visible overflow and no starting-size reductions. */
export function isPetsiesCardFormat (format?: string): boolean {
  return format === PETSIES_CARD_FORMAT;
}

/** Isolated advance of one character in font units per 1000 em. */
export type GlyphAdvance = (family: string, char: string) => number;

export interface CardFieldStyle {
  family: string,
  start: number,
  size: number,
  lineHeight: number,
  maxLines: number
}

export interface CardFit {
  family: string,
  fontSize: number,
  lineHeight: number,
  lines: string[]
}

export const cardFamilies = [
  'MontserratExtraBold',
  'MontserratMediumItalic',
  'MontserratSemiBold',
  'MontserratBold',
  'MontserratRegular',
  'PlayfairDisplaySemiBold',
  'LaBelleAuroreRegular'
];

/** Text printed for a field; the value of a recipient or sender is already trimmed and substituted. */
export function cardFieldText (name: string, value: string): string {
  if (name === 'to') return `${value},`;
  if (name === 'from') return `— ${value}`;
  return value;
}

/**
 * The style Magento exported for the field plus the format's fixed behaviour: single lines, a message limited by its
 * box height and, in the Budsies format only, smaller starting sizes (as ratios of the exported size) for long names and
 * values from $1,000.
 */
export function cardFieldStyle (field: PreviewField, value: string, balance?: number, format?: string): CardFieldStyle | undefined {
  const { fontFamily: family, fontSize: size, lineHeight } = field;
  if (!family || !size || !lineHeight) return undefined;
  const reduce = !isPetsiesCardFormat(format);
  switch (field.name) {
    case 'to':
      return { family, start: reduce && Array.from(value).length > 12 ? Math.max(1, Math.round(size * 40 / 52)) : size, size, lineHeight, maxLines: 1 };
    case 'message':
      return { family, start: size, size, lineHeight, maxLines: Infinity };
    case 'from':
    case 'code':
      return { family, start: size, size, lineHeight, maxLines: 1 };
    case 'balance':
      return { family, start: reduce && balance !== undefined && balance >= 100000 ? Math.max(1, Math.round(size * 20 / 25)) : size, size, lineHeight, maxLines: 1 };
  }
  return undefined;
}

function wrap (text: string, width: number, fontSize: number, family: string, advance: GlyphAdvance): string[] | null {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const chars = Array.from(paragraph);
    if (!chars.length) {
      lines.push('');
      continue;
    }
    while (chars.length) {
      let total = 0;
      let end = 0;
      let space: number | null = null;
      for (let i = 0; i < chars.length; i++) {
        // Images and generated boxes have a fixed advance; other glyphs the same float operations as Dompdf's
        // point-based width, converted back to px.
        if (isEmojiImage(chars[i])) total += IMAGE_ADVANCE * fontSize;
        else if (chars[i] === FALLBACK) total += FALLBACK_ADVANCE * fontSize;
        else total += advance(family, chars[i]) * (fontSize * 0.75) / 1000 / 0.75;
        if (Math.ceil(total * 1000) / 1000 > width) break;
        end = i + 1;
        if (/^\s$/u.test(chars[i])) space = end;
      }
      if (end === 0) return null;
      if (end < chars.length && space !== null) end = space;
      lines.push(chars.splice(0, end).join(''));
    }
  }
  return lines;
}

/**
 * Largest size fitting the text with every break as a space, then the buyer's breaks restored in order while they
 * still fit at that size.
 */
export function fitCardText (
  text: string,
  style: CardFieldStyle,
  box: { width: number, height: number },
  advance: GlyphAdvance
): CardFit | undefined {
  const parts = text.replace(/\r\n|\r/g, '\n').split('\n');
  const fits = (candidate: string, size: number): CardFit | undefined => {
    const fontSize = size * SCALE;
    const lines = wrap(candidate, box.width, fontSize, style.family, advance);
    const lineHeight = style.lineHeight * size / style.size * SCALE;
    return lines && lines.length <= style.maxLines && lines.length * lineHeight <= box.height + 0.000001
      ? { family: style.family, fontSize, lineHeight, lines }
      : undefined;
  };
  // A replacement space never starts a line: it is dropped after a kept break or at the start.
  const join = (separators: string[]) => separators.reduce((result, separator, index) =>
    (separator !== ' ' || (result !== '' && !result.endsWith('\n')) ? result + separator : result) + parts[index + 1], parts[0]);
  const spaces = parts.slice(1).map(() => ' ');
  const joined = join(spaces);
  for (let size = style.start; size >= 1; size--) {
    let result = fits(joined, size);
    if (!result) continue;
    const separators = [...spaces];
    separators.forEach((_, index) => {
      separators[index] = '\n';
      const retained = fits(join(separators), size);
      if (retained) result = retained;
      else separators[index] = ' ';
    });
    return result;
  }
  return undefined;
}
