import CartItem from '../types/CartItem'
import { getPlushieId } from './cart-line.function'

/** Magento joins equal standard products into one line itself, so an add sends only the added quantity */
export function isStandardProduct (product: CartItem): boolean {
  const options = product.product_option?.extension_attributes as Record<string, any> | undefined

  return !product.is_custom_product &&
    !getPlushieId(product) &&
    !product.extension_attributes?.customization_state?.length &&
    !product.giftcard_options &&
    !options?.am_giftcard_options &&
    !['bundle_options', 'custom_options', 'configurable_item_options'].some(
      (name) => Object.keys(options?.[name] || {}).length
    )
}
