import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { AmGiftCardType } from '../types/AmGiftCard.type';
import { AmGiftCardOptions } from '../types/AmGiftCardOptions';
import { GiftCardBuilderChoices } from '../types/GiftCardBuilderChoices';
import { constructorProductBySku, constructorUpgradeNames } from './constructor-labels';
import { petsiesProductByVariantSku, petsiesUpgradeNames } from './petsies-constructor-products';
import { constructorToday } from './constructor-timezones';

const MESSAGE_PREVIEW_THRESHOLD = 100;
const MESSAGE_PREVIEW_LENGTH = 90;

export interface GiftCardDelivery {
  kind: 'immediate' | 'christmas' | 'scheduled' | 'physical',
  /** Recipient calendar day, YYYY-MM-DD. */
  date?: string,
  timezone?: string
}

export interface GiftCardCoverage {
  /** Budsies product, or the id of a Petsies product choice. */
  product: string,
  quantity: number,
  /** English upgrade names, in saved order. */
  upgrades: string[],
  countryCode: string,
  /** False when the estimate left out shipping and tax; absent for older product choices. */
  includeShippingAndTax?: boolean
}

export interface GiftCardDetails {
  recipientName?: string,
  recipientEmail?: string,
  senderName?: string,
  message?: string,
  delivery: GiftCardDelivery,
  coverage?: GiftCardCoverage
}

function nonEmpty (value?: string): string | undefined {
  return value && value.trim() ? value : undefined;
}

/** A date-only value is already the recipient's day; a returned Magento timestamp is UTC. */
function recipientDay (value: string, timezone: string): string {
  const [day, time] = value.split(/[ T]/);
  if (!time) return day;
  return constructorToday(timezone, new Date(`${day}T${time}Z`));
}

function getDelivery (options: AmGiftCardOptions): GiftCardDelivery {
  if (options.am_giftcard_type === AmGiftCardType.PHYSICAL) return { kind: 'physical' };

  const value = options.am_giftcard_date_delivery;
  if (!value) return { kind: 'immediate' };

  const timezone = options.am_giftcard_date_delivery_timezone as string;
  const date = recipientDay(value, timezone);
  return { kind: date.endsWith('-12-25') ? 'christmas' : 'scheduled', date, timezone };
}

function getCoverage (choices?: GiftCardBuilderChoices): GiftCardCoverage | undefined {
  if (!choices?.product_sku) return undefined;
  const petsies = petsiesProductByVariantSku(choices.product_sku);
  const product = petsies?.id || constructorProductBySku(choices.product_sku);
  if (!product || !choices.quantity) return undefined;
  if (!choices.shipping_country && choices.include_shipping_and_tax !== false) return undefined;
  return {
    product,
    quantity: choices.quantity,
    upgrades: (choices.upgrade_codes || []).map(code =>
      petsies ? petsiesUpgradeNames[code] : constructorUpgradeNames[product][code]
    ),
    countryCode: choices.shipping_country || '',
    ...(choices.include_shipping_and_tax === undefined ? {} : { includeShippingAndTax: choices.include_shipping_and_tax })
  };
}

export function getGiftCardDetails (options?: AmGiftCardOptions, choices?: GiftCardBuilderChoices): GiftCardDetails | undefined {
  if (!options) return undefined;
  return {
    recipientName: nonEmpty(options.am_giftcard_recipient_name),
    recipientEmail: nonEmpty(options.am_giftcard_recipient_email),
    senderName: nonEmpty(options.am_giftcard_sender_name),
    message: nonEmpty(options.am_giftcard_message),
    delivery: getDelivery(options),
    coverage: getCoverage(choices)
  };
}

export function getCartItemGiftCardDetails (item: Pick<Product, 'product_option'>): GiftCardDetails | undefined {
  const attributes = item.product_option?.extension_attributes;
  return getGiftCardDetails(attributes?.am_giftcard_options, attributes?.budsies_gift_card_builder_choices);
}

/** Short month, day and year of a recipient calendar day: Dec 25, 2026. */
export function formatGiftCardDay (day: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(`${day}T00:00:00Z`));
}

/** Generic long name of a saved zone, such as Eastern Time. */
export function formatGiftCardZone (day: string, timezone: string): string | undefined {
  return new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'longGeneric' })
    .formatToParts(new Date(`${day}T12:00:00Z`))
    .find(part => part.type === 'timeZoneName')?.value;
}

/** Collapsed text of a message longer than the threshold, or undefined when it shows whole. */
export function getGiftCardMessagePreview (message: string): string | undefined {
  const folded = message.replace(/\s+/g, ' ').trim();
  if (folded.length <= MESSAGE_PREVIEW_THRESHOLD) return undefined;

  const lastSpace = folded.slice(0, MESSAGE_PREVIEW_LENGTH + 1).lastIndexOf(' ');
  let end = lastSpace > 0 ? lastSpace : MESSAGE_PREVIEW_LENGTH;
  const lastUnit = folded.charCodeAt(end - 1);
  if (lastSpace <= 0 && lastUnit >= 0xD800 && lastUnit <= 0xDBFF) {
    end -= 1;
  }
  return `${folded.slice(0, end).replace(/[\s.,;:!?]+$/, '')}…`;
}
