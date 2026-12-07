import { Dictionary } from 'src/modules/budsies';

import GiftCard from './GiftCard';
import GiftCardTemplate from './GiftCardTemplate.interface';
import { ConstructorEstimate } from '../helpers/constructor-estimate';

export type ShippingEstimateEntry =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; estimate: ConstructorEstimate };

export default interface GiftCardState {
  appliedGiftCard: Dictionary<GiftCard>,
  giftCardTemplate: Dictionary<GiftCardTemplate>,
  giftCardTemplateIdsByStoreId: Dictionary<number[]>,
  isGiftCardProcessing: boolean,
  shippingEstimates: Record<string, ShippingEstimateEntry>
}
