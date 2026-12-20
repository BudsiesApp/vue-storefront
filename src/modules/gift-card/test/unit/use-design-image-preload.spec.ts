import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';
import { useDesignImagePreload } from '../../composables/use-design-image-preload';

jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  getThumbnailPath: (path: string, width: number, height: number) => `${path}@${width}x${height}`
}));

const design = (id: number, extra: Record<string, unknown> = {}) => adaptGiftCardImage({
  id, title: `Card ${id}`, image_path: `/card-${id}.png`, width: 580, height: 387, elements: [], ...extra
});

let requested: string[];
let readyState: string;
let idleCallbacks: (() => void)[];

class FakeImage {
  public fetchPriority = '';
  private currentSrcset = '';
  public set srcset (value: string) { this.currentSrcset = value; }
  public set src (value: string) { requested.push(`${value}|${this.fetchPriority}|${this.currentSrcset}`); }
}

const mountWith = (designs: ReturnType<typeof design>[], options = {}) => {
  const list = ref(designs);
  const wrapper = mount(defineComponent({
    setup () {
      useDesignImagePreload(list, options);
      return () => null;
    }
  }));
  return { list, wrapper };
};

describe('gift card design image preload', () => {
  beforeEach(() => {
    requested = [];
    idleCallbacks = [];
    readyState = 'loading';
    (global as any).Image = FakeImage;
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => readyState });
    (window as any).requestIdleCallback = (callback: () => void) => idleCallbacks.push(callback);
  });

  it('waits for the window load event before scheduling one idle batch', () => {
    mountWith([design(1)]);
    expect(idleCallbacks).toHaveLength(0);
    window.dispatchEvent(new Event('load'));
    expect(idleCallbacks).toHaveLength(1);
    expect(requested).toHaveLength(0);
  });

  it('waits for a late catalog and schedules once', async () => {
    readyState = 'complete';
    const { list } = mountWith([]);
    expect(idleCallbacks).toHaveLength(0);
    list.value = [design(1)];
    await Promise.resolve();
    list.value = [design(1), design(2)];
    await Promise.resolve();
    expect(idleCallbacks).toHaveLength(1);
  });

  it('requests the first memorial preview, then thumbnails, then other previews in catalog order', () => {
    readyState = 'complete';
    mountWith([design(1), design(2, { is_memorial: true }), design(3, { is_memorial: true })], { memorialFirst: true });
    idleCallbacks[0]();
    const preview = (id: number) => `/card-${id}.png@580x387|low|/card-${id}.png@580x387 1x, /card-${id}.png@1160x774 2x`;
    const thumbnail = (id: number) => `/card-${id}.png@256x171|low|`;
    expect(requested).toEqual([
      preview(2),
      thumbnail(1), thumbnail(2), thumbnail(3),
      preview(1), preview(3)
    ]);
  });

  it('starts with the thumbnails when memorial designs have no priority', () => {
    readyState = 'complete';
    mountWith([design(1), design(2, { is_memorial: true })]);
    idleCallbacks[0]();
    const preview = (id: number) => `/card-${id}.png@580x387|low|/card-${id}.png@580x387 1x, /card-${id}.png@1160x774 2x`;
    expect(requested).toEqual([
      '/card-1.png@256x171|low|', '/card-2.png@256x171|low|',
      preview(1), preview(2)
    ]);
  });

  it('requests wide designs in proportion or at the fixed thumbnail height', () => {
    readyState = 'complete';
    const wide = design(1, { width: 580, height: 259 });
    mountWith([wide]);
    mountWith([wide], { thumbnailHeight: 171 });
    idleCallbacks.forEach(callback => callback());
    expect(requested.filter(url => url.includes('@256x'))).toEqual(['/card-1.png@256x114|low|', '/card-1.png@256x171|low|']);
  });
});
