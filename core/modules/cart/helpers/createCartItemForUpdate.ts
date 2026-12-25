import config from 'config'
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import { getProductOptions } from 'src/modules/shared';
import { getCartItemExtensionAttributes } from 'src/modules/customization-system';

/** Builds the item of an `update` request. Without `itemId` the server adds a new item. */
const createCartItemForUpdate = (
  clientItem: CartItem,
  { itemId, qty }: { itemId?: number | string, qty: number }
): CartItem => {
  const sku = clientItem.parentSku && config.cart.setConfigurableProductOptions ? clientItem.parentSku : clientItem.sku
  const productOption = getProductOptions(clientItem);

  // An existing Amasty gift card line keeps its stored options and builder choices. Magento returns the resolved
  // balance in am_giftcard_amount; resubmitting it makes Magento treat a custom amount as a preset and reject the update.
  if (itemId && productOption.extension_attributes.am_giftcard_options) {
    delete productOption.extension_attributes.am_giftcard_options;
    delete productOption.extension_attributes.budsies_gift_card_builder_choices;
    delete productOption.extension_attributes.budsies_gift_card_memorial_answer;
  }

  return {
    sku,
    ...(itemId ? { item_id: itemId } : {}),
    qty,
    product_option: productOption,
    giftcard_options: clientItem.giftcard_options ? { ...clientItem.giftcard_options, qty } : undefined,
    extension_attributes: getCartItemExtensionAttributes(clientItem)
  } as any as CartItem
}

export default createCartItemForUpdate
