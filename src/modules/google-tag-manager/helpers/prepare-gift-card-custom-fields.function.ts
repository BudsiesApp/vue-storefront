import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import type { AmGiftCardOptions } from 'src/modules/gift-card/types/AmGiftCardOptions';
import { getCartItemGiftCardDetails } from 'src/modules/gift-card/helpers/gift-card-details';
import { constructorAmountPresets } from 'src/modules/gift-card/helpers/constructor-amount-presets';

/** Gift card fields for the `add_to_cart` of one added card; undefined for any other product. */
export function prepareGiftCardCustomFields (cartItem: Product) {
  const details = getCartItemGiftCardDetails(cartItem);

  if (!details) {
    return undefined;
  }

  const options = cartItem.product_option?.extension_attributes?.am_giftcard_options as AmGiftCardOptions;

  const amount = Number(options.am_giftcard_amount || options.am_giftcard_amount_custom);
  const { coverage } = details;
  const design = (cartItem.gift_card_images_data || []).find(image => image.id === options.am_giftcard_image);

  return {
    gift_card_type: coverage?.product ?? (constructorAmountPresets.includes(amount) ? 'amount_preset' : 'amount_custom'),
    ...(coverage ? { gift_card_upgrades: coverage.upgrades.length > 0 } : {}),
    gift_card_design: design?.title || String(options.am_giftcard_image),
    gift_card_delivery: details.delivery.kind
  };
}
