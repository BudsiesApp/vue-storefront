import { profileCases, renderPage, resetPageState } from './constructor-fixtures';

type Resized = (entries: { contentRect: { width: number } }[]) => void;

let width = 0;
let resized: Resized[] = [];

async function resize (newWidth: number) {
  width = newWidth;
  resized.forEach(callback => callback([{ contentRect: { width } }]));
  await new Promise(resolve => requestAnimationFrame(resolve));
}

describe.each(profileCases)('Gift card constructor page: message field size: %s', (_name, profile) => {
  beforeAll(() => {
    // jsdom has no layout: a shown box's content height grows by one line per `width / 10` characters.
    Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
      configurable: true,
      get () { return width ? 70 + 20 * Math.floor(this.value.length / (width / 10)) : 0; }
    });
  });

  afterAll(() => {
    delete (HTMLTextAreaElement.prototype as any).scrollHeight;
  });

  beforeEach(() => {
    resetPageState();
    width = 0;
    resized = [];
    (global as any).ResizeObserver = class {
      public constructor (callback: Resized) {
        resized.push(callback);
      }

      public observe () {}
      public disconnect () {}
    };
  });

  it('keeps its three-row height while hidden and grows and shrinks with the message once shown', async () => {
    const wrapper = await renderPage(profile);
    const message = wrapper.find('#constructor-message');
    const height = () => (message.element as HTMLTextAreaElement).style.height;
    expect(height()).toBe('auto');

    await wrapper.find('[data-next]').trigger('click');
    await resize(200);
    await message.setValue('Merry Christmas, sweetie! Can\'t wait to see what you draw. Love you!');
    expect(height()).toBe('130px');
    await message.setValue('Hi');
    expect(height()).toBe('70px');
    wrapper.destroy();
  });

  it('fits the message again when its width changes', async () => {
    const wrapper = await renderPage(profile);
    const message = wrapper.find('#constructor-message');
    const height = () => (message.element as HTMLTextAreaElement).style.height;
    await wrapper.find('[data-next]').trigger('click');
    await resize(400);
    await message.setValue('Merry Christmas, sweetie! Can\'t wait to see what you draw. Love you!');
    expect(height()).toBe('90px');

    await resize(200);
    expect(height()).toBe('130px');
    await resize(400);
    expect(height()).toBe('90px');
    wrapper.destroy();
  });
});
