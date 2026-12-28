/** The product a calculated card was meant to cover. */
export interface GiftCardProductChoices {
  product_sku: string,
  quantity: number,
  upgrade_codes: string[],
  shipping_country: string
}

/**
 * What a constructor card was meant to do; Magento stores and returns it unchanged.
 * A card with a preset or custom amount has only the email choice; older cards have only the product members.
 */
export interface GiftCardBuilderChoices extends Partial<GiftCardProductChoices> {
  /** Who the card email goes to. */
  email_to?: 'buyer' | 'recipient',
  /** Whether the calculated amount included estimated shipping and tax. */
  include_shipping_and_tax?: boolean
}
