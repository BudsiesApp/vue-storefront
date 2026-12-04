import { AmGiftCardOptions } from '../types/AmGiftCardOptions';
import { AmGiftCardType } from '../types/AmGiftCard.type';
import { GiftCardImage } from '../types/GiftCardImage';

export const COVERAGE_OPTION = 'am_giftcard_covers';
const COVERAGE_ELEMENT = 'covers';

export interface PreviewField {
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  css: string
}

export function adaptGiftCardImage (image: GiftCardImage) {
  return {
    id: image.id,
    title: image.title,
    image: image.image_path,
    width: image.width,
    height: image.height,
    fields: image.elements.map((field): PreviewField => ({
      name: field.name === COVERAGE_ELEMENT ? 'coverage' : field.name,
      x: field.pos_x, y: field.pos_y,
      width: field.width, height: field.height,
      css: field.custom_css || ''
    }))
  };
}

export interface ConstructorCard {
  imageId: number,
  amountCents: number,
  sender: string,
  recipient: string,
  email: string,
  message: string,
  coverage: string,
  scheduled: boolean,
  timezone: string,
  year: number
}

export function makeConstructorCardOptions (card: ConstructorCard): AmGiftCardOptions {
  const options: AmGiftCardOptions = {
    am_giftcard_image: card.imageId,
    am_giftcard_amount: 0,
    am_giftcard_amount_custom: card.amountCents / 100,
    am_giftcard_sender_name: card.sender,
    am_giftcard_recipient_name: card.recipient,
    am_giftcard_recipient_email: card.email,
    am_giftcard_message: card.message,
    am_giftcard_type: AmGiftCardType.VIRTUAL,
    [COVERAGE_OPTION]: card.coverage
  };
  if (card.scheduled) {
    options.is_date_delivery = 1;
    options.am_giftcard_date_delivery = `${card.year}-12-25`;
    options.am_giftcard_date_delivery_timezone = card.timezone;
  }
  return options;
}

/** Additional identity fields shared by local and returned Amasty options. */
export function giftCardDeliveryIdentity (options: AmGiftCardOptions): Record<string, string> {
  const flag = options.is_date_delivery;
  const scheduled = Boolean(options.am_giftcard_date_delivery) || flag === true || flag === 1 || flag === '1';
  const identity: Record<string, string> = {};

  if (scheduled) {
    identity.scheduled = '1';
    identity.timezone = options.am_giftcard_date_delivery_timezone || '';
  }
  if (options[COVERAGE_OPTION]) {
    identity.coverage = options[COVERAGE_OPTION];
  }
  return identity;
}
