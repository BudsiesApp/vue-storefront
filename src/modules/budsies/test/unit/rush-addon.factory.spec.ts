import factory from '../../factories/rush-addon.factory';
import isRushAddonApiResponse from '../../models/is-rush-addon-api-response.typeguard';

describe('rush addon destination metadata', () => {
  it.each([
    [undefined, undefined],
    [false, false],
    [0, false],
    [true, true],
    [1, true]
  ])('preserves %s as %s', (isDomestic, expected) => {
    const addon = factory({
      sku: 'rush', text: 'Rush', price: 15, turnaround_time: 7,
      is_domestic: isDomestic, slots_left: 0, is_in_time_for_christmas: true
    });

    expect(addon).toMatchObject({
      id: 'rush', text: 'Rush', price: 15, turnaroundTime: 7,
      slotsLeft: 0, isDomestic: expected, isInTimeForChristmas: true
    });
  });
});

describe('optional rush metadata', () => {
  const row = { sku: 'rush', text: 'Rush', price: 15, turnaround_time: 7 };

  it.each([true, false, undefined, null])('accepts and normalizes holiday flag %s', (flag) => {
    const response = { ...row, slots_left: null, is_holiday_offer: flag };
    expect(isRushAddonApiResponse(response)).toBe(true);
    expect(factory(response)).toMatchObject({ slotsLeft: undefined, isHolidayOffer: flag ?? undefined });
  });

  it('preserves zero and false', () => {
    expect(factory({ ...row, slots_left: 0, is_holiday_offer: false })).toMatchObject({ slotsLeft: 0, isHolidayOffer: false });
    expect(isRushAddonApiResponse(row)).toBe(true);
  });

  it.each([{ slots_left: '0' }, { is_holiday_offer: 0 }])('rejects wrong optional types: %s', (fields) => {
    expect(isRushAddonApiResponse({ ...row, ...fields })).toBe(false);
  });
});
