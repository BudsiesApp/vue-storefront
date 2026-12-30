import { ProductDiscountedPrice } from '@vue-storefront/core/modules/catalog';

export default interface CartState {
  isMicrocartOpen: boolean,
  itemsAfterPlatformTotals: any,
  platformTotals: any,
  platformTotalSegments: any,
  cartIsLoaded: boolean,
  cartServerToken: string,
  pendingCouponCode: string | null,
  shipping: any,
  payment: any,
  isTotalsSyncRequired: boolean,
  // Totals of the current cart from storage. They are only for display.
  storedTotals: any,
  // Keyed by server item ID.
  pendingQuantities: Record<string, number>,
  cartServerLastTotalsSyncDate: number,
  cartItems: any[],
  connectBypassCount: number,
  isLocalDataLoaded: boolean,
  productDiscountedPrice: Record<string, ProductDiscountedPrice>,
  isShippingMethodsSyncing: boolean,
  isShippingMethodsSyncingError: boolean,
  shippingMethodsLookupId: number,
  shippingMethodsLookupContext: { address: string, cart: string } | null,
  cartUpdateDepth: number,
  startupPromise: Promise<unknown> | null,
  connectionPromises: Promise<unknown>[],
  isTotalsSyncing: boolean,
  totalsSyncDepth: number,
  totalsRefreshId: number,
  hasTotalsRefreshFailed: boolean,
  isPaymentMethodsSyncing: boolean,
  isCouponProcessing: boolean,
  exchangeRate: number
}
