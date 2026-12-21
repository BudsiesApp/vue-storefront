import { cardFamilies, GlyphAdvance } from './card-text-fit';
import { hasCardGlyph } from './card-charset';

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
  /** Characters the face lacks: Dompdf prints such a run on its own, a .notdef glyph per UTF-16 unit. */
  missing: boolean
}

/** Splits a fitted line into runs the face prints and runs of characters it lacks; no family means a Montserrat face. */
export function cardTextParts (line: string, family?: string): CardTextPart[] {
  const parts: CardTextPart[] = [];
  for (const char of Array.from(line)) {
    // eslint-disable-next-line no-control-regex
    const missing = !/[\x00-\x1F\x7F]/.test(char) && !hasCardGlyph(char, family);
    const last = parts[parts.length - 1];
    if (last && last.missing === missing) {
      last.text += char;
    } else {
      parts.push({ text: char, missing });
    }
  }
  return parts;
}
