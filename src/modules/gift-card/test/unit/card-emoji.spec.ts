import { EMOJI_SET, FALLBACK, prepareCardValue, substituteCardText } from '../../helpers/card-emoji';

const marker = (text: string) => EMOJI_SET.sequences[text];
const shape = (text: string, family?: string) => substituteCardText(text, family)
  .replace(/[\uE000-\uF8FF]/g, '[E]').replace(new RegExp(FALLBACK, 'gu'), '[B]');

describe('card text substitution', () => {
  it('replaces each emoji with one marker, longest sequence first', () => {
    expect(shape('👨‍👩‍👧')).toBe('[E]');
    expect(shape('👩🏽‍💻')).toBe('[E]');
    expect(shape('👍🏽')).toBe('[E]');
    expect(shape('🎄🎄')).toBe('[E][E]');
  });

  it('maps equivalent flag, keycap and heart spellings to one marker', () => {
    expect(substituteCardText('🏳️‍🌈')).toBe(substituteCardText('🏳‍🌈'));
    expect(substituteCardText('1️⃣')).toBe(substituteCardText('1⃣'));
    expect(substituteCardText('❤')).toBe(substituteCardText('❤️'));
  });

  it('keeps the parts of an unlisted combination and drops stray controls', () => {
    expect(shape('🎄\u200D🎁')).toBe('[E][E]');
    expect(shape('A\uFE0F')).toBe('A');
  });

  it('draws a generated box for unknown emoji, private-use input and supplementary letters', () => {
    expect(shape('🫪\uE000\uF8FF')).toBe('[B][B][B]');
    expect(shape('𝓜𝓮𝓻𝓻𝔂')).toBe('[B][B][B][B][B]');
    expect(shape('A\uFFFDB')).toBe('A\uFFFDB');
  });

  it('keeps names of inherited object properties as literal text', () => {
    for (const text of ['toString', 'valueOf', '__proto__', 'constructor', 'hasOwnProperty']) {
      expect(substituteCardText(`${text}🎄`, 'MontserratRegular')).toBe(text + marker('🎄'));
    }
  });

  it('keeps the bare symbols as text where the face has them, and uses their emoji form where it lacks them', () => {
    const symbols = ['©', '®', '™', '↔', '↕', '↖', '↗', '↘', '↙', '▶', '◀'];
    expect(symbols.map(symbol => shape(symbol, 'MontserratRegular'))).toEqual(symbols);
    expect(shape('↔', 'PlayfairDisplaySemiBold')).toBe('↔');
    expect(shape('▶', 'PlayfairDisplaySemiBold')).toBe('[E]');
    expect(shape('↔', 'LaBelleAuroreRegular')).toBe('[E]');
    expect(shape('©', 'LaBelleAuroreRegular')).toBe('©');
    expect(shape('©️ ™️ ↔️')).toBe('[E] [E] [E]');
  });

  it('trims names once and keeps the message as entered', () => {
    expect(prepareCardValue('to', '  Alex  ')).toBe('Alex');
    expect(prepareCardValue('from', ' 🎄 ')).toBe(substituteCardText('🎄'));
    expect(prepareCardValue('to', 'Abc \uFE0F')).toBe('Abc ');
    expect(prepareCardValue('message', '  Hi \n')).toBe('  Hi \n');
  });
});
