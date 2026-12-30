import { webcrypto } from 'crypto';
import { TextEncoder } from 'util';

import { generateAddressHash } from '@vue-storefront/core/modules/shared/helpers/address-hash-generator';

// jsdom provides neither of them.
Object.assign(window, { TextEncoder });
Object.defineProperty(window, 'crypto', { value: webcrypto });
Object.assign(global, { TextEncoder });

describe('generateAddressHash', () => {
  const address = {
    country: 'GB',
    city: 'London',
    region: '',
    region_id: null,
    postcode: 'SW1A 1AA',
    street: ['1 Main St']
  };

  it('treats a region ID of 0 as no region ID, as Magento does', async () => {
    await expect(generateAddressHash({ ...address, region_id: 0 })).resolves.toBe(await generateAddressHash(address));
  });
});
