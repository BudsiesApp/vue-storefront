import Vue, { ref } from 'vue';
import { mount } from '@vue/test-utils';
import ConstructorPreview from '../../components/constructor/ConstructorPreview.vue';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';
import { EMOJI_SHEET_KEY } from '../../composables/use-emoji-sheet';

jest.mock('@vue-storefront/core/helpers', () => ({
  getThumbnailPath: (path: string, width: number) => (width === 580 ? path : `${path}@${width}`)
}));
jest.mock('uuid', () => ({ v1: () => 'base-image-id' }));
jest.mock('src/modules/shared', () => ({ MimeTypeValue: { IMAGE_AVIF: 'image/avif', IMAGE_WEBP: 'image/webp' } }));
jest.mock('@vue-storefront/core/application-services', () => ({ useI18n: () => ({ t: (key: string) => key }) }));

let mockFontsLoaded: () => void = () => {};
jest.mock('../../helpers/card-glyphs', () => ({
  loadCardFonts: () => new Promise<void>(resolve => { mockFontsLoaded = resolve; }),
  measureCardGlyph: (family: string, char: string) => (char === '\n' ? 0 : 500),
  cardTextParts: jest.requireActual('../../helpers/card-glyphs').cardTextParts
}));

(global as any).ResizeObserver = class {
  public observe () {}
  public disconnect () {}
};

describe('indexed gift card preview', () => {
  it('reserves the image ratio before measurement and displays an unknown balance', async () => {
    const template = adaptGiftCardImage({ id: 4, title: 'Card', image_path: '/card.png', width: 580, height: 387,
      elements: [{ name: 'balance', pos_x: 0, pos_y: 0, width: 100, height: 30 }] });
    const wrapper = mount(ConstructorPreview, { propsData: { template } });
    const viewport = wrapper.find('._viewport').element as HTMLElement;
    expect(viewport.style.height).toBe('');
    for (const layer of ['._fluid-background', '._background']) {
      const image = wrapper.find(`${layer} picture img`);
      expect(image.attributes('src')).toBe('/card.png');
      expect(image.attributes('srcset')).toBe('/card.png 1x, /card.png@1160 2x');
    }
    expect((wrapper.find('._canvas').element as HTMLElement).style.visibility).toBe('hidden');
    expect(wrapper.find('._field').text()).toBe('—');
    await wrapper.setProps({ balance: 0 });
    expect(wrapper.find('._field').text()).toBe('$0.00');
    wrapper.destroy();
  });
  it('renders the registered coordinate plane, styles and text safely', async () => {
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/900x402.png',
      width: 580,
      height: 259,
      elements: [
        {
          name: 'to',
          pos_x: 77,
          pos_y: 138,
          width: 200,
          height: 52,
          custom_css: 'padding: 0; color: rgb(1, 2, 3); font-size: 20px'
        },
        { name: 'balance', pos_x: 308, pos_y: 138, width: 100, height: 52 },
        { name: 'code', pos_x: 366, pos_y: 165, width: 140, height: 54 }
      ]
    });
    const wrapper = mount(ConstructorPreview, {
      propsData: {
        template,
        recipient: '<img src=x onerror=alert(1)>',
        sender: 'Sam',
        message: '',
        coverage: 'Covers one Budsie.',
        balance: 46890
      }
    });
    expect((wrapper.find('._canvas').element as HTMLElement).style.width).toBe('580px');
    expect((wrapper.find('._canvas').element as HTMLElement).style.height).toBe('259px');
    expect((wrapper.find('._field').element as HTMLElement).style.left).toBe('77px');
    expect((wrapper.find('._field').element as HTMLElement).style.top).toBe('138px');
    expect((wrapper.find('._field').element as HTMLElement).style.color).toBe('rgb(1, 2, 3)');
    expect((wrapper.find('._field').element as HTMLElement).style.padding).toBe('0px');
    expect(wrapper.findAll('img')).toHaveLength(2);
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>');
    expect(wrapper.text()).toContain('$468.90');
    expect(wrapper.findAll('._field').at(1).find('div').element.textContent).toBe('$468.90');
    expect(wrapper.text()).toContain('XXXX-XXXX-XXXX');
    expect(wrapper.find('._coverage').exists()).toBe(false);
    await wrapper.setProps({ recipient: 'Alex' });
    expect(wrapper.find('._field').text()).toBe('Alex');
    wrapper.destroy();
  });

  it('ignores the coverage element when present', () => {
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/card.png',
      width: 580,
      height: 259,
      elements: [{ name: 'covers', pos_x: 1, pos_y: 2, width: 300, height: 50 }]
    });
    const wrapper = mount(ConstructorPreview, { propsData: { template, coverage: 'Coverage text', balance: 100 } });
    expect(wrapper.find('._coverage').exists()).toBe(false);
    expect(wrapper.find('._field').exists()).toBe(false);
    wrapper.destroy();
  });

  it('replaces and restores each independent placeholder', async () => {
    const template = adaptGiftCardImage({ id: 99, title: 'Card', image_path: '/card.png', width: 580, height: 259,
      elements: ['to', 'message', 'from'].map(name => ({ name, pos_x: 0, pos_y: 0, width: 100, height: 50 })) });
    const wrapper = mount(ConstructorPreview, { propsData: { template, balance: 5000 } });
    const texts = () => wrapper.findAll('._field').wrappers.map(field => field.text());
    expect(texts()).toEqual(['Recipient name', 'Your message', 'Sender name']);
    await wrapper.setProps({ recipient: 'Alex', message: 'Hello', sender: 'Sam' });
    expect(texts()).toEqual(['Alex', 'Hello', 'Sam']);
    await wrapper.setProps({ recipient: '', message: '', sender: '' });
    expect(texts()).toEqual(['Recipient name', 'Your message', 'Sender name']);
    wrapper.destroy();
  });

  it('scales the registered grid uniformly to the available viewport', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 290 });
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/900x402.png',
      width: 580,
      height: 259,
      elements: []
    });
    const wrapper = mount(ConstructorPreview, { propsData: { template, coverage: 'Coverage text', balance: 100 } });
    await wrapper.vm.$nextTick();
    expect((wrapper.find('._canvas').element as HTMLElement).style.transform).toBe('scale(0.5)');
    expect((wrapper.find('._viewport').element as HTMLElement).style.height).toBe('');
    wrapper.destroy();
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', descriptor);
    } else {
      delete (HTMLElement.prototype as any).clientWidth;
    }
  });

  const style = (font_family: string, font_size: number, line_height: number, color: string) =>
    ({ font_family, font_size, line_height, color });
  const christmasTemplate = () => adaptGiftCardImage({
    id: 61,
    title: 'Christmas 2026: Layout A OG',
    image_path: '/christmas.png',
    width: 580,
    height: 387,
    card_format: 'budsies-3x2-v1',
    elements: [
      { name: 'to', pos_x: 40, pos_y: 60, width: 250, height: 40, custom_css: 'padding:9px;font-size:12px', ...style('MontserratExtraBold', 52, 62, '#fff') },
      { name: 'message', pos_x: 40, pos_y: 110, width: 250, height: 120, ...style('MontserratMediumItalic', 26, 38, '#535353') },
      { name: 'from', pos_x: 40, pos_y: 240, width: 250, height: 30, ...style('MontserratSemiBold', 27, 38, '#535353') },
      { name: 'balance', pos_x: 400, pos_y: 300, width: 120, height: 20, ...style('MontserratExtraBold', 25, 26, '#4D546C') },
      { name: 'code', pos_x: 400, pos_y: 330, width: 150, height: 20, ...style('MontserratBold', 22, 28, '#4D546C') },
      { name: 'title', pos_x: 0, pos_y: 0, width: 100, height: 20, custom_css: 'color:red' }
    ]
  } as any);
  const fieldTexts = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('._field').wrappers.map(field =>
    field.findAll('._line').wrappers.map(line => line.text()));
  const flush = () => new Promise(resolve => setTimeout(resolve, 0));

  it('shows profiled text only once the shipped fonts load, with the final placeholders', async () => {
    const wrapper = mount(ConstructorPreview, { propsData: { template: christmasTemplate() } });
    expect(wrapper.findAll('._field')).toHaveLength(0);
    mockFontsLoaded();
    await flush();
    expect(fieldTexts(wrapper)).toEqual([
      ['Their name,'], ['Your message will appear here.'], ['— Your name'], ['—'], ['XXXX-XXXX-XXXX']
    ]);
    expect(wrapper.findAll('._field.-placeholder')).toHaveLength(3);
    const to = wrapper.find('._field').element as HTMLElement;
    expect(to.style.left).toBe('40px');
    expect(to.style.color).toBe('rgb(255, 255, 255)');
    expect(to.style.fontFamily).toBe('MontserratExtraBold');
    expect(to.style.fontSize).not.toBe('12px');
    // Padding and rotation are fixed by the format, whatever the saved CSS says.
    expect(to.style.padding).toBe('0px');
    expect(to.style.transform).toBe('rotate(-1.1deg)');
    expect((wrapper.findAll('._field').at(3).element as HTMLElement).style.transform).toBe('');
    // Other saved elements are not drawn at all.
    expect(wrapper.findAll('._field')).toHaveLength(5);
    wrapper.destroy();
  });

  it('loads the fonts when the buyer switches from another design to a Christmas one', async () => {
    const plain = adaptGiftCardImage({ id: 4, title: 'Card', image_path: '/card.png', width: 580, height: 387,
      elements: [{ name: 'to', pos_x: 0, pos_y: 0, width: 100, height: 30 }] });
    mockFontsLoaded = () => {};
    const wrapper = mount(ConstructorPreview, { propsData: { template: plain, recipient: 'Alex' } });
    await wrapper.setProps({ template: christmasTemplate() });
    mockFontsLoaded();
    await flush();
    expect(fieldTexts(wrapper)[0]).toEqual(['Alex,']);
    wrapper.destroy();
  });

  it('fits the trimmed buyer text with its breaks and leaves the inputs unchanged', async () => {
    const recipient = '  Alex  ';
    const message = 'Merry\nChristmas';
    const wrapper = mount(ConstructorPreview, {
      propsData: { template: christmasTemplate(), recipient, sender: ' Sam ', message, balance: 15500 }
    });
    mockFontsLoaded();
    await flush();
    expect(fieldTexts(wrapper)).toEqual([['Alex,'], ['Merry', 'Christmas'], ['— Sam'], ['$155.00'], ['XXXX-XXXX-XXXX']]);
    expect(wrapper.findAll('._field.-placeholder')).toHaveLength(0);
    await wrapper.setProps({ message: 'Merry\n\nChristmas' });
    expect(wrapper.findAll('._field').at(1).findAll('._line').wrappers.map(line => line.element.textContent))
      .toEqual(['Merry', '\u00a0', 'Christmas']);
    await wrapper.setProps({ message });
    expect(wrapper.props('recipient')).toBe(recipient);
    expect(wrapper.props('message')).toBe(message);
    await wrapper.setProps({ recipient: '' });
    expect(fieldTexts(wrapper)[0]).toEqual(['Their name,']);
    wrapper.destroy();
  });

  it('draws characters the faces lack as Dompdf does, emoji as glyphs and unsupported emoji as outlines', async () => {
    const message = 'Merry 🎄 Christmas ❤️ ✨ 你好 🫪';
    const wrapper = mount(ConstructorPreview, { propsData: { template: christmasTemplate(), message } });
    mockFontsLoaded();
    await flush();
    const field = wrapper.findAll('._field').at(1);
    expect(field.classes()).toContain('-italic');
    const kinds = field.findAll('._line > span').wrappers.map(part =>
      part.classes().includes('_missing') ? `missing:${part.findAll('._box').length}`
        : part.classes().includes('_glyph') ? (part.find('._outline').exists() ? 'outline' : 'emoji') : part.element.textContent);
    expect(kinds).toEqual(['Merry ', 'emoji', ' Christmas ', 'emoji', ' ', 'emoji', ' ', 'missing:2', ' ', 'outline']);
    expect(wrapper.findAll('._field').at(0).classes()).not.toContain('-italic');
    expect(wrapper.props('message')).toBe(message);
    wrapper.destroy();
  });

  describe('emoji', () => {
    const SHEET = '/assets/fonts/gift-card/emoji-16.0.0-1.avif';
    const petsiesTemplate = () => adaptGiftCardImage({
      id: 62,
      title: 'Petsies',
      image_path: '/petsies.png',
      width: 580,
      height: 387,
      card_format: 'petsies-3x2-v1',
      elements: [
        { name: 'to', pos_x: 321, pos_y: 94, width: 228, height: 29, ...style('PlayfairDisplaySemiBold', 50, 60, '#003E6B') },
        { name: 'message', pos_x: 321, pos_y: 132, width: 228, height: 50, ...style('MontserratRegular', 23, 34, '#535353') },
        { name: 'from', pos_x: 321, pos_y: 190, width: 228, height: 22, ...style('LaBelleAuroreRegular', 30, 44, '#003E6B') }
      ]
    } as any);
    const mountEmoji = async (template: any, props: Record<string, unknown>, sheet = ref<string | undefined>(undefined)) => {
      const wrapper = mount(ConstructorPreview, { propsData: { template, ...props }, provide: { [EMOJI_SHEET_KEY]: sheet } });
      mockFontsLoaded();
      await flush();
      return { wrapper, sheet };
    };
    const glyphs = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('._glyph').wrappers;

    it.each([['budsies', christmasTemplate], ['petsies', petsiesTemplate]])('draws the %s card\'s emoji in all three fields from the sheet once it is ready', async (_name, template) => {
      const { wrapper, sheet } = await mountEmoji(template(), { recipient: '🎄', message: '😊 👍🏽', sender: '🇺🇸' });
      expect(glyphs(wrapper)).toHaveLength(4);
      expect(wrapper.findAll('._art')).toHaveLength(0);
      expect(glyphs(wrapper).map(glyph => glyph.find('._device').text())).toEqual(['🎄', '😊', '👍🏽', '🇺🇸']);
      sheet.value = SHEET;
      await wrapper.vm.$nextTick();
      const art = wrapper.findAll('._art').wrappers;
      expect(art).toHaveLength(4);
      expect(art.every(image => (image.element as HTMLElement).style.backgroundImage === `url(${SHEET})`)).toBe(true);
      const [sheetWidth, sheetHeight] = (art[0].element as HTMLElement).style.backgroundSize.split(' ').map(parseFloat);
      expect(sheetWidth).toBeCloseTo(726 * 1.1 / 64, 6);
      expect(sheetHeight).toBeCloseTo(4092 * 1.1 / 64, 6);
      expect(wrapper.findAll('._device')).toHaveLength(0);
      wrapper.destroy();
    });

    it('keeps the lines when only the artwork switches, and draws an emoji without a cell on the device', async () => {
      const { wrapper, sheet } = await mountEmoji(christmasTemplate(), { message: '🎄👨‍👩‍👧🇨🇦 Merry' });
      expect(glyphs(wrapper).map(glyph => glyph.find('._device').text())).toEqual(['🎄', '👨‍👩‍👧', '🇨🇦']);
      const lines = () => wrapper.findAll('._field').at(1).findAll('._line').wrappers.map(line => [line.findAll('._glyph').length, line.element.lastChild?.textContent]);
      const before = lines();
      sheet.value = SHEET;
      await wrapper.vm.$nextTick();
      expect(lines()).toEqual(before);
      expect(wrapper.findAll('._art').length).toBeGreaterThan(0);
      expect(wrapper.findAll('._device').length + wrapper.findAll('._art').length).toBe(3);
      wrapper.destroy();
    });

    it('draws every equivalent spelling as the same fully qualified device emoji', async () => {
      const { wrapper } = await mountEmoji(christmasTemplate(), { message: '🏳️‍🌈 🏳‍🌈 1️⃣ 1⃣ ❤ ❤️' });
      expect(glyphs(wrapper).map(glyph => glyph.find('._device').text()))
        .toEqual(['🏳️‍🌈', '🏳️‍🌈', '1️⃣', '1️⃣', '❤️', '❤️']);
      wrapper.destroy();
    });

    it('draws one outline per unsupported character and shows the buyer\'s text literally', async () => {
      const { wrapper } = await mountEmoji(christmasTemplate(), { message: '🫪🫪🫪🎁<img>&amp;\uE000' });
      expect(wrapper.findAll('._outline')).toHaveLength(4);
      expect(wrapper.text()).toContain('<img>&amp;');
      expect(wrapper.findAll('img')).toHaveLength(2);
      wrapper.destroy();
    });

    it('draws bare symbols as text or emoji by the field\'s face', async () => {
      const { wrapper } = await mountEmoji(petsiesTemplate(), { recipient: '▶ ↔', message: '↔ © ▶', sender: '↔ ▶' }, ref(SHEET));
      const fields = wrapper.findAll('._field').wrappers;
      // Playfair Display has ↔ but not ▶; Montserrat has both; La Belle Aurore has neither.
      expect(fields.map(field => field.findAll('._glyph').length)).toEqual([1, 0, 2]);
      expect(fields[0].findAll('._art')).toHaveLength(1);
      expect(fields[2].findAll('._art')).toHaveLength(1);
      expect(fields[2].findAll('._device')).toHaveLength(1);
      wrapper.destroy();
    });

    it('does not trim a name again after substitution', async () => {
      const { wrapper } = await mountEmoji(christmasTemplate(), { recipient: 'Abcdefghijkl \uFE0F' });
      expect(wrapper.findAll('._field').at(0).text()).toBe('Abcdefghijkl ,');
      wrapper.destroy();
    });
  });

  it('draws a character as missing only in a field whose face lacks it, and sets each field in its own face', async () => {
    const template = adaptGiftCardImage({
      id: 62,
      title: 'Petsies',
      image_path: '/petsies.png',
      width: 580,
      height: 387,
      card_format: 'petsies-3x2-v1',
      elements: [
        { name: 'to', pos_x: 321, pos_y: 94, width: 228, height: 29, ...style('PlayfairDisplaySemiBold', 50, 60, '#003E6B') },
        { name: 'message', pos_x: 321, pos_y: 132, width: 228, height: 50, ...style('MontserratRegular', 23, 34, '#535353') },
        { name: 'from', pos_x: 321, pos_y: 190, width: 228, height: 22, ...style('LaBelleAuroreRegular', 30, 44, '#003E6B') }
      ]
    } as any);
    // Cyrillic: printed by Playfair Display and Montserrat, missing in La Belle Aurore.
    const wrapper = mount(ConstructorPreview, { propsData: { template, recipient: 'Ж', message: 'Ж', sender: 'Ж' } });
    mockFontsLoaded();
    await flush();
    const fields = wrapper.findAll('._field');
    expect(fields.wrappers.map(field => (field.element as HTMLElement).style.fontFamily))
      .toEqual(['PlayfairDisplaySemiBold', 'MontserratRegular', 'LaBelleAuroreRegular']);
    expect(fields.wrappers.map(field => field.findAll('._box').length)).toEqual([0, 0, 1]);
    // The Petsies format is straight with visible overflow.
    for (const field of fields.wrappers) {
      expect((field.element as HTMLElement).style.transform).toBe('');
      expect((field.element as HTMLElement).style.overflow).toBe('visible');
    }
    wrapper.destroy();
  });

  it('server-renders the profiled card at its final size without fallback-font text', async () => {
    const { createRenderer } = require('vue-server-renderer');
    const html = await createRenderer().renderToString(new Vue({
      render: (h: any) => h(ConstructorPreview, { props: { template: christmasTemplate(), recipient: 'Alex' } })
    }));
    expect(html).toContain('aspect-ratio:580 / 387');
    expect(html).not.toContain('Alex');
    expect(html).not.toContain('Their name');
  });
});
