import { adaptGiftCardImage, makeConstructorCardOptions } from '../../helpers/amasty-contract';
import { constructorCoverage } from '../../helpers/constructor-coverage';
import { normalizeConstructorTimezone } from '../../helpers/constructor-timezones';
import { eligibleConstructorDesigns } from '../../helpers/constructor-designs';

const t = (key: string, values: Record<string, string> = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]);

describe('constructor contracts', () => {
  it('creates a scheduled virtual card or a clean immediate one', () => {
    const card = {
      imageId: 4,
      amountCents: 46890,
      sender: 'A',
      recipient: 'B',
      email: 'b@example.com',
      message: '',
      coverage: 'Coverage',
      scheduled: true,
      timezone: 'America/New_York',
      year: 2026
    };
    expect(makeConstructorCardOptions(card)).toMatchObject({
      am_giftcard_amount: 0,
      am_giftcard_amount_custom: 468.9,
      is_date_delivery: 1,
      am_giftcard_date_delivery: '2026-12-25',
      am_giftcard_date_delivery_timezone: 'America/New_York',
      am_giftcard_covers: 'Coverage'
    });
    expect(makeConstructorCardOptions(card)).toMatchObject({
      am_giftcard_sender_name: 'A',
      am_giftcard_recipient_name: 'B',
      am_giftcard_recipient_email: 'b@example.com',
      am_giftcard_message: ''
    });
    const immediate = makeConstructorCardOptions({ ...card, scheduled: false });
    expect(immediate).not.toHaveProperty('is_date_delivery');
    expect(immediate).not.toHaveProperty('am_giftcard_date_delivery');
    expect(immediate).not.toHaveProperty('am_giftcard_date_delivery_timezone');
  });

  it('adapts the image fields', () => {
    expect(
      adaptGiftCardImage({
        id: 4,
        title: 'Card',
        image_path: '/card.png',
        width: 580,
        height: 259,
        elements: [{ name: 'covers', pos_x: 1, pos_y: 2, width: 3, height: 4, custom_css: 'color:red' }]
      }).fields[0]
    ).toEqual({ name: 'coverage', x: 1, y: 2, width: 3, height: 4, css: 'color:red' });
  });

  it('produces the required coverage sentence', () => {
    expect(
      constructorCoverage(1, 'budsie', ['Faux Fur Fabrics', 'Sneak Peek + Design Guarantee'], 'US', 'United States', t)
    ).toBe(
      'Covers one Budsie with Faux Fur Fabrics and Sneak Peek + Design Guarantee, ' +
        'plus shipping to the United States.'
    );
    expect(
      constructorCoverage(2, 'budsie', ['Faux Fur Fabrics', 'Sneak Peek + Design Guarantee'], 'US', 'United States', t)
    ).toBe(
      'Covers two Budsies, each with Faux Fur Fabrics and Sneak Peek + Design Guarantee, ' +
        'plus shipping to the United States.'
    );
    expect(constructorCoverage(1, 'selfie', [], 'CA', 'Canada', t)).toBe('Covers one Selfie, plus shipping to Canada.');
  });

  it('selects only an exact or equivalent browser zone without defaults', () => {
    const zones = ['Asia/Kolkata', 'America/New_York'].map(value => ({ value, label: value }));
    expect(normalizeConstructorTimezone(zones, 'Asia/Kolkata')).toBe('Asia/Kolkata');
    expect(normalizeConstructorTimezone(zones, 'Asia/Calcutta')).toBe('Asia/Kolkata');
    expect(normalizeConstructorTimezone(zones)).toBe('');
    expect(normalizeConstructorTimezone(zones, '')).toBe('');
    expect(normalizeConstructorTimezone(zones, 'Europe/London')).toBe('');
    expect(normalizeConstructorTimezone(zones, 'Invalid/Zone')).toBe('');
  });

  it('intersects each configured design list with the assigned images', () => {
    const images = [4, 6, 10].map(id => ({
      id,
      title: String(id),
      image_path: '/image',
      width: 580,
      height: 259,
      elements: []
    }));
    expect(eligibleConstructorDesigns(images, [4, 10, 11]).map(image => image.id)).toEqual([4, 10]);
    expect(eligibleConstructorDesigns(images, [6]).map(image => image.id)).toEqual([6]);
  });

  it('uses the article-bearing country phrases and singular and plural nouns', () => {
    const phrases = {
      AE: 'the United Arab Emirates',
      CF: 'the Central African Republic',
      FK: 'the Falkland Islands',
      FO: 'the Faroe Islands',
      GB: 'the United Kingdom',
      GM: 'the Gambia',
      KY: 'the Cayman Islands',
      MV: 'the Maldives',
      NL: 'the Netherlands',
      PH: 'the Philippines',
      SB: 'the Solomon Islands',
      UM: 'the United States Minor Outlying Islands',
      US: 'the United States',
      VG: 'the British Virgin Islands',
      VI: 'the U.S. Virgin Islands'
    };
    for (const [code, phrase] of Object.entries(phrases)) {
      expect(constructorCoverage(1, 'budsie', [], code, 'Other', t)).toBe(
        `Covers one Budsie, plus shipping to ${phrase}.`
      );
    }
    for (const [index, word] of ['one', 'two', 'three', 'four', 'five'].entries()) {
      const quantity = index + 1;
      expect(constructorCoverage(quantity, 'selfie', ['A', 'B'], 'CA', 'Canada', t)).toBe(
        `Covers ${word} ${quantity === 1 ? 'Selfie with' : 'Selfies, each with'} A and B, plus shipping to Canada.`
      );
      expect(constructorCoverage(quantity, 'selfie', [], 'CA', 'Canada', t)).toBe(
        `Covers ${word} ${quantity === 1 ? 'Selfie' : 'Selfies'}, plus shipping to Canada.`
      );
      expect(constructorCoverage(quantity, 'budsie', ['A', 'B'], 'CA', 'Canada', t)).toBe(
        `Covers ${word} ${quantity === 1 ? 'Budsie with' : 'Budsies, each with'} A and B, plus shipping to Canada.`
      );
      expect(constructorCoverage(quantity, 'budsie', [], 'CA', 'Canada', t)).toBe(
        `Covers ${word} ${quantity === 1 ? 'Budsie' : 'Budsies'}, plus shipping to Canada.`
      );
    }
  });
});
