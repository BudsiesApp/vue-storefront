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
  // Totals of the current cart from storage or from another tab. They are only for display.
  displayTotals: any,
  // New quantities that the server has not confirmed yet, by line
  pendingQuantities: Record<string, { qty: number }>,
  // Counts the replacements of the cart, so late work of a previous cart can be recognized
  cartGeneration: number,
  // The cart must be read again, for example after a failed write. Blocks express payment.
  isCartReadDue: boolean,
  isTotalsItemsCorrected: boolean,
  cartServerLastTotalsSyncDate: number,
  cartItems: any[],
  connectBypassCount: number,
  isAddingToCart: boolean,
  isLocalDataLoaded: boolean,
  productDiscountedPrice: Record<string, ProductDiscountedPrice>,
  isShippingMethodsSyncing: boolean,
  isShippingMethodsSyncingError: boolean,
  shippingMethodsLookupId: number,
  isCartSyncing: boolean,
  syncPromise: Promise<unknown> | null,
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
