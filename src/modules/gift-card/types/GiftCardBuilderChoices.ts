/** What a constructor card was meant to cover; Magento stores and returns it unchanged. */
export interface GiftCardBuilderChoices {
  product_sku: string,
  quantity: number,
  upgrade_codes: string[],
  shipping_country: string
}
