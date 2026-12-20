import { isServer } from '@vue-storefront/core/helpers';
import { onBeforeUnmount, onMounted, Ref, watch } from 'vue';
import { adaptGiftCardImage } from '../helpers/amasty-contract';
import { designBackground, designBackgroundSources, designThumbnail } from '../helpers/design-images';

type Design = ReturnType<typeof adaptGiftCardImage>;

export interface DesignPreloadOptions {
  /** Request the first memorial background before the thumbnails. */
  memorialFirst?: boolean,
  /** Fixed thumbnail height of the storefront. */
  thumbnailHeight?: number
}

function preloadThumbnail (design: Design, thumbnailHeight?: number) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = designThumbnail(design, thumbnailHeight);
}

// The srcset goes first so the browser picks the candidate the visible preview will use.
function preloadBackground (design: Design) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.srcset = designBackgroundSources(design).srcset.join(', ');
  image.src = designBackground(design);
}

function preloadAll (designs: Design[], options: DesignPreloadOptions) {
  const firstMemorial = options.memorialFirst ? designs.find(design => design.isMemorial) : undefined;
  if (firstMemorial) preloadBackground(firstMemorial);
  designs.forEach(design => preloadThumbnail(design, options.thumbnailHeight));
  designs.forEach(design => {
    if (design !== firstMemorial) preloadBackground(design);
  });
}

// Fetches every design's images in one low-priority batch once the page has loaded, so Step 2 and design changes show them at once.
export function useDesignImagePreload (designs: Ref<Design[]>, options: DesignPreloadOptions = {}) {
  let cancel = () => {};
  const schedule = (list: Design[]) => {
    const run = () => preloadAll(list, options);
    const startIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(run);
        cancel = () => window.cancelIdleCallback(handle);
        return;
      }
      const timer = setTimeout(run, 0);
      cancel = () => clearTimeout(timer);
    };
    if (document.readyState === 'complete') {
      startIdle();
      return;
    }
    window.addEventListener('load', startIdle, { once: true });
    cancel = () => window.removeEventListener('load', startIdle);
  };

  onMounted(() => {
    if (isServer) return;
    if (designs.value.length) {
      schedule(designs.value);
      return;
    }
    const stop = watch(designs, list => {
      if (!list.length) return;
      stop();
      schedule(list);
    });
    cancel = stop;
  });
  onBeforeUnmount(() => cancel());
}
