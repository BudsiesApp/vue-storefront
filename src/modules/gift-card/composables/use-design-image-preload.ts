import { Ref } from 'vue';
import { adaptGiftCardImage } from '../helpers/amasty-contract';
import { useAfterPageLoad } from './use-after-page-load';
import { designBackground, designBackgroundSources, designThumbnail } from '../helpers/design-images';

type Design = ReturnType<typeof adaptGiftCardImage>;

export interface DesignPreloadOptions {
  /** Request the first memorial background before the thumbnails. */
  memorialFirst?: boolean
}

function preloadThumbnail (design: Design) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = designThumbnail(design);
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
  designs.forEach(preloadThumbnail);
  designs.forEach(design => {
    if (design !== firstMemorial) preloadBackground(design);
  });
}

// Fetches every design's images in one low-priority batch once the page has loaded, so Step 2 and design changes show them at once.
export function useDesignImagePreload (designs: Ref<Design[]>, options: DesignPreloadOptions = {}) {
  useAfterPageLoad(designs, list => list.length > 0, list => {
    const run = () => preloadAll(list, options);
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(run);
      return () => window.cancelIdleCallback(handle);
    }
    const timer = setTimeout(run, 0);
    return () => clearTimeout(timer);
  });
}
