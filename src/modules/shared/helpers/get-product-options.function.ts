import Product, { ProductOptions } from 'core/modules/catalog/types/Product';

export function getProductOptions (product: Pick<Product, 'product_option'>): ProductOptions {
  const productExtensionAttributes = product.product_option?.extension_attributes;

  return {
    extension_attributes: {
      bundle_options: productExtensionAttributes?.bundle_options || [],
      configurable_item_options: productExtensionAttributes?.configurable_item_options || [],
      custom_options: productExtensionAttributes?.custom_options || [],
      am_giftcard_options: productExtensionAttributes?.am_giftcard_options,
      budsies_gift_card_builder_choices: productExtensionAttributes?.budsies_gift_card_builder_choices,
      budsies_gift_card_memorial_answer: productExtensionAttributes?.budsies_gift_card_memorial_answer
    }
  }
}
