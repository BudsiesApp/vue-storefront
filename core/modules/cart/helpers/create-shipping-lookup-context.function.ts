import BaseAddressDetails from '@vue-storefront/core/modules/checkout/types/BaseAddressDetails';

import CartState from '../types/CartState';

/**
 * The part of the address that shipping rates depend on.
 */
export function createShippingLookupAddress (address: BaseAddressDetails): string {
  const region = Number(address.region_id) || address.state || '';
  const zipCode = String(address.zipCode || '');

  return JSON.stringify([
    address.country,
    String(region),
    (address.city || '').toLowerCase(),
    address.country === 'US' ? zipCode.slice(0, 5) : zipCode
  ]);
}

/**
 * The part of the applied totals that shipping rates depend on.
 */
export function createShippingLookupCart (
  { itemsAfterPlatformTotals, platformTotals }: Pick<CartState, 'itemsAfterPlatformTotals' | 'platformTotals'>
): string {
  return JSON.stringify([
    Object.entries<{ qty: number }>(itemsAfterPlatformTotals || {}).map(([itemId, item]) => [itemId, item.qty]),
    platformTotals?.base_subtotal,
    platformTotals?.coupon_code || ''
  ]);
}
