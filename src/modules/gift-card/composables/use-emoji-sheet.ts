import { computed, inject, provide, Ref, ref, shallowRef } from 'vue';
import { adaptGiftCardImage } from '../helpers/amasty-contract';
import { EMOJI_SET } from '../helpers/card-emoji';
import { usesCardFormat } from '../helpers/card-text-fit';
import { useAfterPageLoad } from './use-after-page-load';

type Design = ReturnType<typeof adaptGiftCardImage>;

export const EMOJI_SHEET_KEY = 'giftCardEmojiSheet';
const AVIF_PIXEL = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';

/** The decoded emoji sheet's URL, or undefined while it is unavailable. */
export type EmojiSheet = Readonly<Ref<string | undefined>>;

const decodes = async (image: HTMLImageElement): Promise<boolean> => {
  try {
    await image.decode();
    return true;
  } catch {
    return false;
  }
};

/**
 * Once the page has loaded and an offered design uses the card format, requests the one versioned sheet at low priority
 * and shares it with the previews. Without a sheet the previews draw device emoji.
 */
export function useEmojiSheet (designs: Ref<Design[]>): EmojiSheet {
  // The decoded image belongs to the page, so unmounting releases it.
  const decoded = shallowRef<{ image: HTMLImageElement, url: string } | undefined>(undefined);
  const sheet: EmojiSheet = computed(() => decoded.value?.url);
  const load = async () => {
    const probe = new Image();
    probe.src = AVIF_PIXEL;
    const avif = await decodes(probe);
    const url = `/assets/fonts/gift-card/emoji-${EMOJI_SET.version}.${avif ? 'avif' : 'webp'}`;
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = url;
    if (!await decodes(image)) return;
    decoded.value = { image, url };
  };
  useAfterPageLoad(designs, list => list.some(design => usesCardFormat(design.cardFormat)), () => { load(); });
  provide(EMOJI_SHEET_KEY, sheet);
  return sheet;
}

export function useProvidedEmojiSheet (): EmojiSheet {
  return inject<EmojiSheet>(EMOJI_SHEET_KEY, ref(undefined) as EmojiSheet);
}
