import CartItem from '../types/CartItem'

export function getPlushieId (item: any): string | undefined {
  const plushieId = item?.extension_attributes?.plushie_id

  return plushieId ? String(plushieId) : undefined
}

export function findCartLineById (items: CartItem[], itemId?: number | string): CartItem | undefined {
  if (itemId === undefined || itemId === null) {
    return
  }

  return items.find((item) => String(item.server_item_id) === String(itemId))
}

/** Magento gives a custom product a new item ID on every write, so its plushie ID finds it too */
export function findCartLine (items: CartItem[], product: CartItem): CartItem | undefined {
  const plushieId = getPlushieId(product)

  return findCartLineById(items, product.server_item_id) ||
    (plushieId ? items.find((item) => getPlushieId(item) === plushieId) : undefined)
}

export function getPendingQuantityKey (item: CartItem): string {
  const plushieId = getPlushieId(item)

  return plushieId ? `plushie-${plushieId}` : `item-${item.server_item_id}`
}
