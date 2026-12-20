import { getThumbnailPath } from '@vue-storefront/core/helpers';
import { adaptGiftCardImage } from './amasty-contract';

type Design = ReturnType<typeof adaptGiftCardImage>;

const THUMBNAIL_WIDTH = 256;
const GIFT_CARD_IMAGE_TYPE = 'am_gift_card';

// Each thumbnail keeps its design's exported proportions, so wide cards are never cropped, unless the storefront fixes its height.
export function designThumbnailHeight (design: Design, fixedHeight?: number): number {
  return fixedHeight ?? Math.round(THUMBNAIL_WIDTH * design.height / design.width);
}

export function designThumbnailAspectRatio (design: Design, fixedHeight?: number): number {
  return fixedHeight ? THUMBNAIL_WIDTH / fixedHeight : design.width / design.height;
}

export function designThumbnail (design: Design, fixedHeight?: number): string {
  return getThumbnailPath(design.image, THUMBNAIL_WIDTH, designThumbnailHeight(design, fixedHeight), GIFT_CARD_IMAGE_TYPE);
}

export function designBackground (design: Design): string {
  return getThumbnailPath(design.image, design.width, design.height, GIFT_CARD_IMAGE_TYPE);
}

// The card is laid out at its template size, so high-density screens need a double-size image.
export function designBackgroundSources (design: Design) {
  const double = getThumbnailPath(design.image, design.width * 2, design.height * 2, GIFT_CARD_IMAGE_TYPE);
  return {
    breakpoint: 9999,
    aspectRatio: design.width / design.height,
    srcset: [`${designBackground(design)} 1x`, `${double} 2x`]
  };
}
