import { cardFamilies, GlyphAdvance } from './card-text-fit';
import { hasCardGlyph } from './card-charset';
import { FALLBACK, isEmojiImage, prepareCardValue } from './card-emoji';

let fontsLoading: Promise<void> | undefined;
let context: CanvasRenderingContext2D | null = null;
const advances = new Map<string, number>();

/**
 * Resolves once every shipped face has settled, so no glyph is measured while a face is still loading. A face
 * that fails stays failed in the browser, which then draws it with a fallback font; measuring that same fallback
 * keeps the fit right, so a failed load still resolves and the preview shows its text.
 */
export function loadCardFonts (): Promise<void> {
  fontsLoading = fontsLoading || Promise.allSettled(cardFamilies.map(family => document.fonts.load(`16px ${family}`)))
    .then(() => undefined);
  return fontsLoading;
}

/**
 * Isolated glyph advance at 1000 px, as Dompdf's per-mille font metrics: control characters have no width, and a
 * character the face lacks advances by a space instead of a browser fallback font's glyph.
 */
export const measureCardGlyph: GlyphAdvance = (family, char) => {
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1F\x7F]/.test(char)) return 0;
  if (!hasCardGlyph(char, family)) return measureCardGlyph(family, ' ');
  const key = `${family}:${char}`;
  let advance = advances.get(key);
  if (advance === undefined) {
    context = context || document.createElement('canvas').getContext('2d');
    if (!context) return 0;
    context.font = `1000px ${family}`;
    advance = Math.round(context.measureText(char).width);
    advances.set(key, advance);
  }
  return advance;
};

export interface CardTextPart {
  text: string,
  /**
   * `missing`: characters the face lacks, which Dompdf prints on its own, a .notdef glyph per UTF-16 unit;
   * `image`: one substituted emoji; `fallback`: one generated box.
   */
  kind: 'text' | 'missing' | 'image' | 'fallback'
}

/** Splits a fitted line into runs the face prints, runs of characters it lacks, emoji and generated boxes. */
export function cardTextParts (line: string, family?: string): CardTextPart[] {
  const parts: CardTextPart[] = [];
  for (const char of Array.from(line)) {
    // eslint-disable-next-line no-control-regex
    const control = /[\x00-\x1F\x7F]/.test(char);
    const kind = isEmojiImage(char) ? 'image'
      : char === FALLBACK ? 'fallback'
        : !control && !hasCardGlyph(char, family) ? 'missing' : 'text';
    const last = parts[parts.length - 1];
    if (last && last.kind === kind && (kind === 'text' || kind === 'missing')) {
      last.text += char;
    } else {
      parts.push({ text: char, kind });
    }
  }
  return parts;
}

/** Whether a field's text prints a box: a generated box or a character its face lacks, after substitution. */
export function hasUnprintableCardText (name: string, value: string, family?: string): boolean {
  return cardTextParts(prepareCardValue(name, value, family), family).some(part => part.kind === 'missing' || part.kind === 'fallback');
}
