import { adaptGiftCardImage, makeConstructorCardOptions } from '../../helpers/amasty-contract';
import { christmasDeliveryAvailable, constructorToday, normalizeConstructorTimezone, validConstructorDate } from '../../helpers/constructor-timezones';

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
        elements: [{ name: 'covers', pos_x: 1, pos_y: 2, width: 3, height: 4, custom_css: 'color:red' }]
      }).fields[0]
    ).toEqual({ name: 'coverage', x: 1, y: 2, width: 3, height: 4, css: 'color:red' });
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
    expect(christmasDeliveryAvailable([], '09:00', new Date('2026-12-25T00:00:00Z'))).toBe(false);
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
