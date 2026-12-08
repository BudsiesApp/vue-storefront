import { Dictionary } from 'src/modules/budsies';

import GiftCard from './GiftCard';
import GiftCardTemplate from './GiftCardTemplate.interface';
import { ShippingAndTaxRates } from '../helpers/constructor-shipping-and-tax-rates';

export type ShippingAndTaxRatesEntry =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; rates: ShippingAndTaxRates };

export default interface GiftCardState {
  appliedGiftCard: Dictionary<GiftCard>,
  giftCardTemplate: Dictionary<GiftCardTemplate>,
  giftCardTemplateIdsByStoreId: Dictionary<number[]>,
  isGiftCardProcessing: boolean,
  shippingAndTaxRates: Record<string, ShippingAndTaxRatesEntry>
}
