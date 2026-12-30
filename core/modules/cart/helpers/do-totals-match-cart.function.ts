import CartItem from '../types/CartItem'

export function doTotalsMatchCart (totals: any, cartId: string, items: CartItem[]): boolean {
  if (!cartId || totals?.cartId !== cartId || !totals.platformTotalSegments) {
    return false
  }

  const totalsItems = totals.itemsAfterPlatformTotals

  return Object.keys(totalsItems).length === items.length &&
    items.every((item) => totalsItems[item.server_item_id]?.qty === item.qty)
}
