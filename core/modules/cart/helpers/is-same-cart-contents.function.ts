import CartItem from '../types/CartItem'

const describe = (items: CartItem[]): string => JSON.stringify(
  items.map((item) => `${item.server_item_id}:${item.qty}:${item.checksum}`).sort()
)

/** Compares the lines by ID, quantity and options. Order, prices and product data are ignored. */
export function isSameCartContents (items: CartItem[], otherItems: CartItem[]): boolean {
  return describe(items) === describe(otherItems)
}
