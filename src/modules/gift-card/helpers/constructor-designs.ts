import { GiftCardImage } from '../types/GiftCardImage';
import { ConstructorPlush } from './constructor-shipping';
import { adaptGiftCardImage } from './amasty-contract';

export const constructorDesignIds: Record<ConstructorPlush, number[]> = {
  budsie: [4, 6, 7, 8, 9],
  selfie: [4, 6, 7, 8, 9]
};

export function eligibleConstructorDesigns (images: GiftCardImage[], ids: number[]) {
  return images.filter(image => ids.includes(Number(image.id))).map(adaptGiftCardImage);
}
