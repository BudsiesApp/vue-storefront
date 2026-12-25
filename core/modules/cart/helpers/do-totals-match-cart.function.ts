import CartItem from '../types/CartItem'

/** Totals describe the cart only with the same cart ID, the same items and the same quantities */
export function doTotalsMatchCart (totals: any, cartId: string, items: CartItem[]): boolean {
  if (!cartId || totals?.cartId !== cartId || !totals.platformTotalSegments) {
    return false
  }

  const totalsItems = totals.itemsAfterPlatformTotals

  return Object.keys(totalsItems).length === items.length &&
    items.every((item) => totalsItems[item.server_item_id]?.qty === item.qty)
}
