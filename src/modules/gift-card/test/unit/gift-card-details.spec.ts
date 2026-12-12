import { AmGiftCardType } from '../../types/AmGiftCard.type';
import { AmGiftCardOptions } from '../../types/AmGiftCardOptions';
import { makeBuilderChoices } from '../../helpers/amasty-contract';
import { constructorBundleSkus, constructorCountryPhrase, constructorQuantityPhrase } from '../../helpers/constructor-labels';
import {
  formatGiftCardDay,
  formatGiftCardZone,
  getCartItemGiftCardDetails,
  getGiftCardDetails,
  getGiftCardMessagePreview
} from '../../helpers/gift-card-details';

const baseOptions: AmGiftCardOptions = {
  am_giftcard_image: 4,
  am_giftcard_amount: 0,
  am_giftcard_amount_custom: 100,
  am_giftcard_sender_name: 'Grandpa Joe',
  am_giftcard_recipient_name: 'Emma',
  am_giftcard_recipient_email: 'emma@example.com',
  am_giftcard_message: 'Merry Christmas',
  am_giftcard_type: AmGiftCardType.VIRTUAL
};

describe('gift card details', () => {
  it('reads an amount-only card without coverage and leaves the source unchanged', () => {
    const source = JSON.parse(JSON.stringify(baseOptions));
    const details = getGiftCardDetails(baseOptions);

    expect(details).toEqual({
      recipientName: 'Emma',
      recipientEmail: 'emma@example.com',
      senderName: 'Grandpa Joe',
      message: 'Merry Christmas',
      delivery: { kind: 'immediate' },
      coverage: undefined
    });
    expect(baseOptions).toEqual(source);
  });

  it('omits an absent or blank message', () => {
    expect(getGiftCardDetails({ ...baseOptions, am_giftcard_message: '  ' })?.message).toBeUndefined();
    expect(getGiftCardDetails({ ...baseOptions, am_giftcard_message: undefined })?.message).toBeUndefined();
  });

  it('returns nothing without Amasty options', () => {
    expect(getGiftCardDetails(undefined)).toBeUndefined();
    expect(getCartItemGiftCardDetails({})).toBeUndefined();
  });

  describe('delivery', () => {
    const scheduled = (date: string, timezone = 'America/New_York', flag?: number) => getGiftCardDetails({
      ...baseOptions,
      am_giftcard_date_delivery: date,
      am_giftcard_date_delivery_timezone: timezone,
      ...(flag ? { is_date_delivery: flag } : {})
    })?.delivery;

    it('keeps a date-only value as the recipient day', () => {
      expect(scheduled('2026-12-25', 'America/New_York', 1)).toEqual({ kind: 'christmas', date: '2026-12-25', timezone: 'America/New_York' });
      expect(scheduled('2027-01-02', 'America/Los_Angeles', 1)).toEqual({ kind: 'scheduled', date: '2027-01-02', timezone: 'America/Los_Angeles' });
    });

    it('parses a returned UTC timestamp and converts it to the recipient day without the scheduling flag', () => {
      expect(scheduled('2026-12-25 12:00:00')).toEqual({ kind: 'christmas', date: '2026-12-25', timezone: 'America/New_York' });
      expect(scheduled('2027-01-02 15:00:00', 'America/Los_Angeles')).toEqual({ kind: 'scheduled', date: '2027-01-02', timezone: 'America/Los_Angeles' });
    });

    it('uses the recipient day when it differs from the UTC day', () => {
      expect(scheduled('2026-12-26 03:00:00', 'America/Los_Angeles')).toMatchObject({ kind: 'christmas', date: '2026-12-25' });
      expect(scheduled('2026-12-25 03:00:00', 'America/Los_Angeles')).toMatchObject({ kind: 'scheduled', date: '2026-12-24' });
      expect(scheduled('2026-12-24 23:00:00', 'Asia/Tokyo')).toMatchObject({ kind: 'christmas', date: '2026-12-25' });
    });

    it('does not depend on the browser zone', () => {
      const original = process.env.TZ;
      process.env.TZ = 'Pacific/Auckland';
      try {
        expect(scheduled('2026-12-25')?.date).toBe('2026-12-25');
        expect(scheduled('2026-12-26 03:00:00', 'America/Los_Angeles')?.date).toBe('2026-12-25');
      } finally {
        process.env.TZ = original;
      }
    });

    it('does not promise delivery for an undated physical card and keeps its other details', () => {
      const physical = { ...baseOptions, am_giftcard_type: AmGiftCardType.PHYSICAL };
      const details = getGiftCardDetails(physical);

      expect(details?.delivery).toEqual({ kind: 'physical' });
      expect(details).toMatchObject({ recipientName: 'Emma', recipientEmail: 'emma@example.com', senderName: 'Grandpa Joe', message: 'Merry Christmas' });
      expect(getGiftCardDetails(JSON.parse(JSON.stringify(physical)))).toEqual(details);
      expect(getGiftCardDetails(baseOptions)?.delivery).toEqual({ kind: 'immediate' });
      expect(physical.am_giftcard_type).toBe(AmGiftCardType.PHYSICAL);
    });

    it('formats short month, day and year', () => {
      expect(formatGiftCardDay('2026-12-25')).toBe('Dec 25, 2026');
      expect(formatGiftCardDay('2027-01-02')).toBe('Jan 2, 2027');
    });

    it('names the saved zone generically', () => {
      expect(formatGiftCardZone('2026-12-25', 'America/New_York')).toBe('Eastern Time');
      expect(formatGiftCardZone('2027-07-02', 'America/Los_Angeles')).toBe('Pacific Time');
    });
  });

  describe('coverage', () => {
    const cover = (sku: string, quantity: number, upgrades: string[], country = 'US') =>
      getGiftCardDetails(baseOptions, makeBuilderChoices(sku, quantity, upgrades, country))?.coverage;

    it('names two upgraded Budsies per card', () => {
      expect(cover(constructorBundleSkus.budsie, 2, ['faux_furs', 'sneak_peek'], 'CA')).toEqual({
        product: 'budsie',
        quantity: 2,
        upgrades: ['Faux Fur Fabrics', 'Sneak Peek + Design Guarantee'],
        countryCode: 'CA'
      });
    });

    it('covers a Selfie without upgrades and a commission', () => {
      expect(cover(constructorBundleSkus.selfie, 1, [])).toMatchObject({ product: 'selfie', upgrades: [] });
      expect(cover(constructorBundleSkus.commission, 1, [])).toMatchObject({ product: 'commission', upgrades: [] });
    });

    it('uses per-product upgrade names', () => {
      expect(cover(constructorBundleSkus.selfie, 1, ['sneak_peek', 'recordable_voice'])?.upgrades)
        .toEqual(['Sneak Peek', 'Voice Recorder + Sewn-in Pouch']);
    });

    it('has no coverage without builder choices', () => {
      expect(getGiftCardDetails(baseOptions)?.coverage).toBeUndefined();
    });

    it('reads options and choices from a cart item', () => {
      const details = getCartItemGiftCardDetails({
        product_option: {
          extension_attributes: {
            am_giftcard_options: baseOptions,
            budsies_gift_card_builder_choices: makeBuilderChoices(constructorBundleSkus.budsie, 1, [], 'US')
          }
        }
      } as any);
      expect(details?.coverage?.product).toBe('budsie');
    });

    it('words the shipping country', () => {
      expect(constructorCountryPhrase('US')).toBe('the United States');
      expect(constructorCountryPhrase('CA')).toBe('Canada');
    });

    it('phrases quantity with the number always included', () => {
      expect(constructorQuantityPhrase('selfie', 1)).toEqual({ key: '{quantity} {plush}', values: { quantity: 1, plush: 'Selfie' } });
      expect(constructorQuantityPhrase('budsie', 2).values).toEqual({ quantity: 2, plush: 'Budsies' });
      expect(constructorQuantityPhrase('commission', 1).key).toBe('{quantity} Specialty Commission');
    });
  });

  describe('message preview', () => {
    it('shows 100 units or fewer whole, after folding whitespace', () => {
      expect(getGiftCardMessagePreview('a'.repeat(100))).toBeUndefined();
      expect(getGiftCardMessagePreview(`${'a'.repeat(49)}\n\n  ${'b'.repeat(49)}`)).toBeUndefined();
    });

    it('collapses from 101 units at the last space within 90 units', () => {
      const text = `${'word '.repeat(19)}${'x'.repeat(30)}`;
      expect(text.replace(/\s+/g, ' ').length).toBeGreaterThan(100);
      expect(getGiftCardMessagePreview(text)).toBe(`${'word '.repeat(17)}word…`);
      expect(getGiftCardMessagePreview(`${'a'.repeat(100)}b`)).toBe(`${'a'.repeat(90)}…`);
    });

    it('drops trailing sentence punctuation before the ellipsis', () => {
      expect(getGiftCardMessagePreview(`${'word '.repeat(16)}end. ${'x'.repeat(40)}`)).toBe(`${'word '.repeat(16)}end…`);
    });

    it('folds line breaks into one paragraph', () => {
      expect(getGiftCardMessagePreview(`first line\nsecond line ${'x'.repeat(100)}`)).toBe('first line second line…');
    });

    it('hard-cuts a message without spaces and keeps a surrogate pair whole', () => {
      expect(getGiftCardMessagePreview('a'.repeat(120))).toBe(`${'a'.repeat(90)}…`);
      const emoji = `${'a'.repeat(89)}😀${'b'.repeat(30)}`;
      expect(getGiftCardMessagePreview(emoji)).toBe(`${'a'.repeat(89)}…`);
      expect(getGiftCardMessagePreview(`${'a'.repeat(88)}😀${'b'.repeat(30)}`)).toBe(`${'a'.repeat(88)}😀…`);
    });
  });
});
