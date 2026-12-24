import config from 'config'
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import { getProductOptions } from 'src/modules/shared';
import { getCartItemExtensionAttributes } from 'src/modules/customization-system';

const createCartItemForUpdate = (clientItem: CartItem, serverItem: any, updateIds = false, mergeQty = false): CartItem => {
  const sku = clientItem.parentSku && config.cart.setConfigurableProductOptions ? clientItem.parentSku : clientItem.sku
  const qty = mergeQty ? (clientItem.qty + serverItem.qty) : clientItem.qty

  if (clientItem.giftcard_options) {
    clientItem.giftcard_options.qty = qty;
  }

  const quoteId = clientItem.server_cart_id || serverItem?.quote_id;
  const item_id = clientItem.server_item_id || serverItem?.item_id;
  const productOption = getProductOptions(clientItem);

  // An existing Amasty gift card line keeps its stored options and builder choices. Magento returns the resolved
  // balance in am_giftcard_amount; resubmitting it makes Magento treat a custom amount as a preset and reject the update.
  if (item_id && productOption.extension_attributes.am_giftcard_options) {
    delete productOption.extension_attributes.am_giftcard_options;
    delete productOption.extension_attributes.budsies_gift_card_builder_choices;
    delete productOption.extension_attributes.budsies_gift_card_memorial_answer;
  }

  const cartItem = {
    sku,
    ...((serverItem && serverItem.item_id) ? { item_id: serverItem.item_id } : {}),
    qty,
    product_option: productOption,
    giftcard_options: clientItem.giftcard_options ? clientItem.giftcard_options : undefined,
    extension_attributes: getCartItemExtensionAttributes(clientItem)
  } as any as CartItem

  if (quoteId && item_id) {
    return {
      ...cartItem,
      quoteId,
      item_id
    }
  }

  return cartItem
}

export default createCartItemForUpdate
