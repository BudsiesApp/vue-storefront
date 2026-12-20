import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';
import { useDesignImagePreload } from '../../composables/use-design-image-preload';
import ConstructorPreviewPanel from '../../components/constructor/ConstructorPreviewPanel.vue';

jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  getThumbnailPath: (path: string, width: number, height: number) => `${path}@${width}x${height}`
}));

jest.mock('@storefront-ui/vue', () => ({
  SfHeading: { render: (h: any) => h('div') },
  SfRadio: { render (this: any, h: any) { return h('div', this.$scopedSlots.label()); } }
}));
jest.mock('src/modules/budsies/components/BaseImage.vue', () => ({
  props: ['src', 'aspectRatio'],
  render (this: any, h: any) { return h('img', { attrs: { src: this.src, 'data-ratio': this.aspectRatio } }); }
}));
jest.mock('../../components/constructor/ConstructorPreview.vue', () => ({ render: (h: any) => h('div') }));

const design = (id: number, width: number, height: number) => adaptGiftCardImage({
  id, title: `Card ${id}`, image_path: `/card-${id}.png`, width, height, elements: []
});
const designs = [design(1, 580, 387), design(2, 580, 259)];

describe('Gift card design thumbnails', () => {
  it('shows each design uncropped at its aspect ratio and reuses the preloaded thumbnail URL', () => {
    const requested: string[] = [];
    const originalImage = window.Image;
    const originalReadyState = Object.getOwnPropertyDescriptor(document, 'readyState');
    class FakeImage {
      public fetchPriority = '';
      public srcset = '';
      public set src (value: string) { requested.push(value); }
    }
    Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
    window.Image = FakeImage as unknown as typeof Image;
    jest.useFakeTimers();
    try {
      const preload = mount(defineComponent({ setup () { useDesignImagePreload(ref(designs)); return () => null; } }));
      jest.runOnlyPendingTimers();
      const panel = mount(ConstructorPreviewPanel, {
        propsData: { designs, template: designs[0], value: 1, recipient: '', sender: '', message: '' },
        mocks: { $t: (key: string) => key }
      });
      const images = panel.findAll('img').wrappers;
      expect(images.map(image => image.attributes('src'))).toEqual(['/card-1.png@256x171', '/card-2.png@256x114']);
      expect(images.map(image => Number(image.attributes('data-ratio')))).toEqual([580 / 387, 580 / 259]);
      expect(requested.filter(url => url.includes('@256x'))).toEqual(images.map(image => image.attributes('src')));
      preload.destroy();
      panel.destroy();
    } finally {
      window.Image = originalImage;
      jest.useRealTimers();
      if (originalReadyState) Object.defineProperty(document, 'readyState', originalReadyState);
    }
  });
});
