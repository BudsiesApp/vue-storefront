import { ConstructorProduct } from '../helpers/constructor-shipping';

export enum GiftCardBuilderEvents {
  START = 'gift-card-builder-start',
  CHOICE = 'gift-card-builder-choice',
  PERSONALIZE = 'gift-card-builder-personalize'
}

export type GiftCardBuilderChoicePayload =
  | { field: 'product', value: ConstructorProduct }
  | { field: 'quantity', value: number }
  | { field: 'upgrades', value: boolean }
  | { field: 'amount', value: 'preset' | 'custom' }
  | { field: 'country', value: string }
  | { field: 'state', value: 'selected' | 'unknown' }
  | { field: 'design', value: string }
  | { field: 'delivery', value: 'immediate' | 'christmas' | 'scheduled' }
  | { field: 'email_to', value: 'buyer' | 'recipient' };

export interface GiftCardBuilderPersonalizePayload {
  type: ConstructorProduct | 'amount_preset' | 'amount_custom',
  /** Undefined for amount gifts, so that the data layer drops an earlier value. */
  upgrades: boolean | undefined
}
