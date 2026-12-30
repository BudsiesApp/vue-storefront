import { Store } from 'vuex';

import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import SavedCartItem from '@vue-storefront/core/modules/cart/types/SavedCartItem';
import RootState from '@vue-storefront/core/types/RootState';
import { PriceHelper } from 'src/modules/shared';

import { prepareCartItemData } from './prepare-cart-item-data.function';

export function prepareAddedCartItemData (
  addedProduct: CartItem,
  savedItem: SavedCartItem,
  store: Store<RootState>
) {
  const cartItems: CartItem[] = store.getters['cart/getCartItems'];
  const cartLine = cartItems.find(item => item.server_item_id === savedItem.item_id);

  if (cartLine) {
    const savedLine = {
      ...cartLine,
      qty: addedProduct.qty,
      extension_attributes: {
        ...cartLine.extension_attributes,
        budsies_quote_item_totals: savedItem.extension_attributes?.budsies_quote_item_totals
      }
    };
    if (PriceHelper.hasCartItemTotals(savedLine)) return prepareCartItemData(savedLine, store);
  }

  // No amounts from this write: use selected-option pricing, not a DTO retained from a previous cart or order.
  return prepareCartItemData({
    ...addedProduct,
    name: cartLine?.name ?? addedProduct.name,
    extension_attributes: { ...addedProduct.extension_attributes, budsies_quote_item_totals: undefined }
  }, store);
}
