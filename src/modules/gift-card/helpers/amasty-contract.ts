import { AmGiftCardOptions } from '../types/AmGiftCardOptions';
import { AmGiftCardType } from '../types/AmGiftCard.type';
import { GiftCardBuilderChoices, GiftCardProductChoices } from '../types/GiftCardBuilderChoices';
import { GiftCardImage } from '../types/GiftCardImage';
import { GiftCardMemorialAnswer } from '../types/GiftCardMemorialAnswer';

const COVERAGE_ELEMENT = 'covers';

export interface PreviewField {
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  css: string,
  fontFamily?: string,
  fontSize?: number,
  lineHeight?: number,
  color?: string
}

export function adaptGiftCardImage (image: GiftCardImage) {
  return {
    id: image.id,
    title: image.title,
    image: image.image_path,
    width: image.width,
    height: image.height,
    cardFormat: image.card_format,
    isMemorial: image.is_memorial === true,
    fields: image.elements.filter(field => field.name !== COVERAGE_ELEMENT).map((field): PreviewField => ({
      name: field.name,
      x: field.pos_x, y: field.pos_y,
      width: field.width, height: field.height,
      css: field.custom_css || '',
      fontFamily: field.font_family,
      fontSize: field.font_size,
      lineHeight: field.line_height,
      color: field.color
    }))
  };
}

export function makeBuilderChoices (productSku: string, quantity: number, upgradeCodes: string[], country: string): GiftCardProductChoices {
  return { product_sku: productSku, quantity, upgrade_codes: upgradeCodes, shipping_country: country };
}

export interface ConstructorCard {
  imageId: number,
  amountCents: number,
  sender: string,
  recipient: string,
  email: string,
  message: string,
  scheduled: boolean,
  timezone: string,
  year: number
  date?: string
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
    am_giftcard_type: AmGiftCardType.VIRTUAL
  };
  if (card.scheduled) {
    options.is_date_delivery = 1;
    options.am_giftcard_date_delivery = card.date || `${card.year}-12-25`;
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
  }
  return identity;
}

/** The memorial answer as an identity member; absent for callers that do not collect it, so older checksums hold. */
export function giftCardMemorialAnswerIdentity (answer?: GiftCardMemorialAnswer): Record<string, string> {
  return answer ? { memorial_answer: answer } : {};
}

/** Builder choices as one identity value, so a returned card matches the line that sent the same choices. */
export function giftCardBuilderChoicesIdentity (choices?: GiftCardBuilderChoices): Record<string, string> {
  if (!choices) {
    return {};
  }
  const identity: (string | string[] | null)[] = [];
  if (choices.product_sku !== undefined) {
    identity.push(
      String(choices.product_sku),
      String(choices.quantity),
      // An omitted list and an empty list are different saved values, so they stay different lines.
      choices.upgrade_codes === undefined ? null : choices.upgrade_codes.map(String),
      String(choices.shipping_country)
    );
  }
  // Members added later are appended only when supplied, so a card without them keeps its earlier identity.
  if (choices.email_to !== undefined) {
    identity.push(`email_to:${choices.email_to}`);
  }
  if (choices.include_shipping_and_tax !== undefined) {
    identity.push(`include_shipping_and_tax:${choices.include_shipping_and_tax}`);
  }
  return { choices: JSON.stringify(identity) };
}
