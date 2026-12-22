import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';
import { useEmojiSheet } from '../../composables/use-emoji-sheet';

jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));

const design = (id: number, extra: Record<string, unknown> = {}) => adaptGiftCardImage({
  id, title: `Card ${id}`, image_path: `/card-${id}.png`, width: 580, height: 387, elements: [], ...extra
});
const legacy = (id: number) => design(id);
const profiled = (id: number) => design(id, { card_format: 'budsies-3x2-v1' });

let requested: string[];
let decodeResult: (url: string) => Promise<void>;
let readyState: string;

class FakeImage {
  public fetchPriority = '';
  private url = '';
  public set src (value: string) {
    this.url = value;
    if (!value.startsWith('data:')) requested.push(`${value}|${this.fetchPriority}`);
  }
  public decode () { return decodeResult(this.url); }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const mountWith = (designs: ReturnType<typeof design>[]) => {
  const list = ref(designs);
  let sheet: ReturnType<typeof useEmojiSheet>;
  const wrapper = mount(defineComponent({
    setup () {
      sheet = useEmojiSheet(list);
      return () => null;
    }
  }));
  return { list, wrapper, sheet: () => sheet };
};

describe('gift card emoji sheet', () => {
  beforeEach(() => {
    requested = [];
    readyState = 'complete';
    decodeResult = () => Promise.resolve();
    (global as any).Image = FakeImage;
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => readyState });
  });

  it('requests only the AVIF sheet at low priority after load, without any typing, and publishes it once decoded', async () => {
    const { sheet } = mountWith([legacy(1), profiled(2)]);
    expect(sheet().value).toBeUndefined();
    await flush();
    expect(requested).toEqual(['/assets/fonts/gift-card/emoji-16.0.0-1.avif|low']);
    expect(sheet().value).toBe('/assets/fonts/gift-card/emoji-16.0.0-1.avif');
  });

  it('requests only the WebP sheet where AVIF cannot be decoded', async () => {
    decodeResult = url => (url.startsWith('data:image/avif') ? Promise.reject(new Error('unsupported')) : Promise.resolve());
    const { sheet } = mountWith([profiled(1)]);
    await flush();
    expect(requested).toEqual(['/assets/fonts/gift-card/emoji-16.0.0-1.webp|low']);
    expect(sheet().value).toBe('/assets/fonts/gift-card/emoji-16.0.0-1.webp');
  });

  it('waits for the window load event and for a late design list, in either order', async () => {
    readyState = 'loading';
    const { list } = mountWith([]);
    window.dispatchEvent(new Event('load'));
    await flush();
    expect(requested).toEqual([]);
    list.value = [profiled(1)];
    await flush();
    expect(requested).toHaveLength(1);
  });

  it('does not request a sheet before the page has loaded', async () => {
    readyState = 'loading';
    mountWith([profiled(1)]);
    await flush();
    expect(requested).toEqual([]);
    window.dispatchEvent(new Event('load'));
    await flush();
    expect(requested).toHaveLength(1);
  });

  it('requests no sheet when every design is a legacy template', async () => {
    const { list } = mountWith([legacy(1), legacy(2)]);
    await flush();
    expect(requested).toEqual([]);
    list.value = [legacy(3)];
    await flush();
    expect(requested).toEqual([]);
  });

  it('requests the sheet once however often the designs change', async () => {
    const { list } = mountWith([profiled(1)]);
    await flush();
    list.value = [profiled(2), profiled(3)];
    await flush();
    expect(requested).toHaveLength(1);
  });

  it('leaves the sheet unavailable when it fails to decode, without a second request', async () => {
    decodeResult = url => (url.startsWith('data:') ? Promise.resolve() : Promise.reject(new Error('broken')));
    const { sheet } = mountWith([profiled(1)]);
    await flush();
    expect(sheet().value).toBeUndefined();
    expect(requested).toHaveLength(1);
  });
});
