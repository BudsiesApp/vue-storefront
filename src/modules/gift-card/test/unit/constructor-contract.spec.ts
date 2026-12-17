import { adaptGiftCardImage, makeBuilderChoices, makeConstructorCardOptions } from '../../helpers/amasty-contract';
import { christmasDeliveryAvailable, constructorSeasonYear, creativityKitInSeason, formatConstructorDeliveryTime, constructorToday, normalizeConstructorTimezone, validConstructorDate } from '../../helpers/constructor-timezones';

describe('constructor contracts', () => {
  it('creates a scheduled virtual card or a clean immediate one', () => {
    const card = {
      imageId: 4,
      amountCents: 46890,
      sender: 'A',
      recipient: 'B',
      email: 'b@example.com',
      message: '',
      scheduled: true,
      timezone: 'America/New_York',
      year: 2026
    };
    expect(makeConstructorCardOptions(card)).toMatchObject({
      am_giftcard_amount: 0,
      am_giftcard_amount_custom: 468.9,
      is_date_delivery: 1,
      am_giftcard_date_delivery: '2026-12-25',
      am_giftcard_date_delivery_timezone: 'America/New_York'
    });
    expect(makeConstructorCardOptions(card)).not.toHaveProperty('am_giftcard_covers');
    expect(makeConstructorCardOptions({ ...card, date: '2027-01-02' }).am_giftcard_date_delivery).toBe('2027-01-02');
    expect(makeConstructorCardOptions(card)).toMatchObject({
      am_giftcard_sender_name: 'A',
      am_giftcard_recipient_name: 'B',
      am_giftcard_recipient_email: 'b@example.com',
      am_giftcard_message: ''
    });
    const immediate = makeConstructorCardOptions({ ...card, scheduled: false, date: '2027-01-02' });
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
        elements: [
          { name: 'covers', pos_x: 1, pos_y: 2, width: 3, height: 4, custom_css: 'color:red' },
          { name: 'to', pos_x: 5, pos_y: 6, width: 7, height: 8, custom_css: 'color:blue' }
        ]
      }).fields
    ).toEqual([{ name: 'to', x: 5, y: 6, width: 7, height: 8, css: 'color:blue' }]);
  });

  it('keeps the exported card format only on the templates that have one', () => {
    const image = { id: 4, title: 'Christmas 2026: Snow Day light blue', image_path: '/card.jpg', width: 580, height: 387, elements: [] };
    expect(adaptGiftCardImage({ ...image, card_format: 'budsies-3x2-v1' })).toMatchObject({
      id: 4, title: 'Christmas 2026: Snow Day light blue', cardFormat: 'budsies-3x2-v1'
    });
    expect(adaptGiftCardImage(image).cardFormat).toBeUndefined();
  });

  it('carries the memorial flag only where it is exactly true', () => {
    const image = { id: 4, title: 'Design', image_path: '/card.png', width: 580, height: 387, elements: [], card_format: 'petsies-3x2-v1' };
    expect(adaptGiftCardImage({ ...image, is_memorial: true })).toMatchObject({ isMemorial: true, title: 'Design', image: '/card.png', cardFormat: 'petsies-3x2-v1' });
    expect(adaptGiftCardImage({ ...image, is_memorial: false }).isMemorial).toBe(false);
    expect(adaptGiftCardImage(image).isMemorial).toBe(false);
    expect(adaptGiftCardImage({ ...image, is_memorial: 'yes' as any }).isMemorial).toBe(false);
  });

  it('carries the exported final style of a field and none for legacy fields', () => {
    const element = { name: 'to', pos_x: 1, pos_y: 2, width: 3, height: 4, custom_css: 'padding:9px' };
    const image = { id: 4, title: 'Design', image_path: '/card.png', width: 580, height: 387 };
    expect(adaptGiftCardImage({
      ...image,
      card_format: 'budsies-3x2-v1',
      elements: [{ ...element, font_family: 'MontserratBold', font_size: 52, line_height: 62, color: '#4D546C' }]
    }).fields[0]).toEqual({
      name: 'to', x: 1, y: 2, width: 3, height: 4, css: 'padding:9px',
      fontFamily: 'MontserratBold', fontSize: 52, lineHeight: 62, color: '#4D546C'
    });
    expect(adaptGiftCardImage({ ...image, elements: [element] }).fields[0].fontFamily).toBeUndefined();
  });

  it.each([
    ['2026-10-25T03:59:59Z', false],
    ['2026-10-25T04:00:00Z', true],
    ['2026-12-16T04:59:59Z', true],
    ['2026-12-16T05:00:00Z', false],
    ['2027-01-10T12:00:00Z', false],
    ['2027-10-25T04:00:00Z', true],
    ['2027-12-16T05:00:00Z', false]
  ])('offers the Creativity Kit at %s: %s', (now, shown) => {
    expect(creativityKitInSeason(new Date(now))).toBe(shown);
  });

  it.each([['07:00', '7am'], ['07:30', '7:30am'], ['13:30', '1:30pm'], ['00:00', '12am'], ['12:00', '12pm']])(
    'formats the %s delivery time as %s', (time, label) => {
      expect(formatConstructorDeliveryTime(time)).toBe(label);
    }
  );

  it('builds ordered product choices including commission without upgrades', () => {
    expect(makeBuilderChoices('bundle', 2, ['second', 'first'], 'CA')).toEqual({ product_sku: 'bundle', quantity: 2, upgrade_codes: ['second', 'first'], shipping_country: 'CA' });
    expect(makeBuilderChoices('commission', 1, [], 'US').upgrade_codes).toEqual([]);
  });

  it('offers only the October through Christmas local window', () => {
    const zones = ['America/Los_Angeles', 'America/New_York'].map(value => ({ value, label: value }));
    expect(constructorSeasonYear(zones, '07:00', new Date('2026-10-25T03:59:59Z'))).toBeUndefined();
    expect(constructorSeasonYear(zones, '07:00', new Date('2026-10-25T04:00:00Z'))).toBe(2026);
    expect(constructorSeasonYear(zones.slice().reverse(), '07:00', new Date('2026-10-25T04:00:00Z'))).toBe(2026);
    expect(christmasDeliveryAvailable(zones, '07:00', new Date('2026-12-25T14:59:59Z'), 2026)).toBe(true);
    expect(christmasDeliveryAvailable(zones, '07:00', new Date('2026-12-25T15:00:00Z'), 2026)).toBe(false);
    const mixed = new Date('2027-01-01T05:30:00Z');
    expect(constructorSeasonYear(zones, '07:00', mixed)).toBeUndefined();
    expect(christmasDeliveryAvailable(zones, '07:00', mixed, 2026)).toBe(false);
    const next = new Date('2027-01-01T09:00:00Z');
    expect(constructorSeasonYear(zones, '07:00', next)).toBeUndefined();
    expect(christmasDeliveryAvailable(zones, '07:00', next, 2027)).toBe(false);
    expect(christmasDeliveryAvailable(zones, '07:00', next, 2026)).toBe(false);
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

  it('offers Christmas until the delivery time in the last offered zone', () => {
    const zones = ['Pacific/Honolulu', 'Europe/London', 'America/New_York'].map(value => ({ value, label: value }));
    expect(christmasDeliveryAvailable(zones, '09:00', new Date('2026-12-25T18:59:59Z'))).toBe(true);
    expect(christmasDeliveryAvailable(zones, '09:00', new Date('2026-12-25T19:00:00Z'))).toBe(false);
    expect(christmasDeliveryAvailable(zones.slice().reverse(), '09:00', new Date('2026-12-25T19:01:00Z'))).toBe(false);
  });

  it('validates a real calendar day against today in the selected zone', () => {
    const now = new Date('2026-12-25T02:00:00Z');
    expect(constructorToday('America/New_York', now)).toBe('2026-12-24');
    expect(constructorToday('Asia/Tokyo', now)).toBe('2026-12-25');
    expect(validConstructorDate('2026-12-24', 'America/New_York', now)).toBe(true);
    expect(validConstructorDate('2026-12-24', 'Asia/Tokyo', now)).toBe(false);
    expect(validConstructorDate('2026-02-30', 'Asia/Tokyo', now)).toBe(false);
    expect(validConstructorDate('', 'Asia/Tokyo', now)).toBe(false);
    expect(validConstructorDate('2026-12-25', '', now)).toBe(false);
  });

});
