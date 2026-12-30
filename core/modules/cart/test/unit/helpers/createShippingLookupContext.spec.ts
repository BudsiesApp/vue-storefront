import { createShippingLookupAddress } from '@vue-storefront/core/modules/cart/helpers/create-shipping-lookup-context.function';

const address = {
  firstName: 'Jane',
  lastName: 'Doe',
  country: 'US',
  state: 'New York',
  region_id: 43,
  city: 'New York',
  streetAddress: '1 Main St',
  apartmentNumber: '',
  zipCode: '10001',
  phoneNumber: '1',
  vat_id: ''
};

describe('createShippingLookupAddress', () => {
  it.each([
    ['another street', { streetAddress: '2 Main St' }],
    ['the region text of the same region ID', { state: 'NY' }],
    ['another letter case of the city', { city: 'NEW YORK' }],
    ['the last four digits of a US ZIP+4 code', { zipCode: '10001-1234' }]
  ])('ignores %s', (_, change) => {
    expect(createShippingLookupAddress({ ...address, ...change })).toBe(createShippingLookupAddress(address));
  });

  it.each([
    ['the region ID', { region_id: 12 }],
    ['the city', { city: 'Albany' }],
    ['the ZIP code', { zipCode: '10002' }],
    ['the country', { country: 'CA' }]
  ])('follows %s', (_, change) => {
    expect(createShippingLookupAddress({ ...address, ...change })).not.toBe(createShippingLookupAddress(address));
  });

  it('takes the region text when the region ID is 0', () => {
    const textRegion = { ...address, country: 'GB', region_id: null, state: 'Kent' };

    expect(createShippingLookupAddress({ ...textRegion, region_id: 0 })).toBe(createShippingLookupAddress(textRegion));
    expect(createShippingLookupAddress({ ...textRegion, state: 'Essex' }))
      .not.toBe(createShippingLookupAddress(textRegion));
  });

  it('compares a postcode outside the US as a whole', () => {
    const canadian = { ...address, country: 'CA', zipCode: 'K1A 0B1' };

    expect(createShippingLookupAddress({ ...canadian, zipCode: 'K1A 0B2' }))
      .not.toBe(createShippingLookupAddress(canadian));
  });
});
