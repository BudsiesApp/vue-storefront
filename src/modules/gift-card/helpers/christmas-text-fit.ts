/** Mirrors Magento's ChristmasTextFitter and ChristmasText plugin (#37352 storefront contract). */
export const CHRISTMAS_RENDER_PROFILE = 'budsies-christmas-2026';

const SCALE = 580 / 1200;

/** Isolated advance of one character in font units per 1000 em. */
export type GlyphAdvance = (family: string, char: string) => number;

export interface ChristmasFieldStyle {
  family: string,
  start: number,
  size: number,
  lineHeight: number,
  maxLines: number
}

export interface ChristmasFit {
  family: string,
  fontSize: number,
  lineHeight: number,
  lines: string[]
}

export const christmasFamilies = ['MontserratExtraBold', 'MontserratMediumItalic', 'MontserratSemiBold', 'MontserratBold'];

/** Text printed for a field; recipient and sender use their trimmed value, as stored in the order. */
export function christmasFieldText (name: string, value: string): string {
  if (name === 'to') return `${value.trim()},`;
  if (name === 'from') return `— ${value.trim()}`;
  return value;
}

export function christmasFieldStyle (name: string, value: string, balance?: number): ChristmasFieldStyle | undefined {
  switch (name) {
    case 'to':
      return { family: 'MontserratExtraBold', start: Array.from(value.trim()).length > 12 ? 40 : 52, size: 52, lineHeight: 62, maxLines: 1 };
    case 'message':
      return { family: 'MontserratMediumItalic', start: 26, size: 26, lineHeight: 38, maxLines: Infinity };
    case 'from':
      return { family: 'MontserratSemiBold', start: 27, size: 27, lineHeight: 38, maxLines: 1 };
    case 'balance':
      return { family: 'MontserratExtraBold', start: balance !== undefined && balance >= 100000 ? 20 : 25, size: 25, lineHeight: 26, maxLines: 1 };
    case 'code':
      return { family: 'MontserratBold', start: 22, size: 22, lineHeight: 28, maxLines: 1 };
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
        // The same float operations as Dompdf's point-based width, converted back to px.
        total += advance(family, chars[i]) * (fontSize * 0.75) / 1000 / 0.75;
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
export function fitChristmasText (
  text: string,
  style: ChristmasFieldStyle,
  box: { width: number, height: number },
  advance: GlyphAdvance
): ChristmasFit | undefined {
  const parts = text.replace(/\r\n|\r/g, '\n').split('\n');
  const fits = (candidate: string, size: number): ChristmasFit | undefined => {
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
