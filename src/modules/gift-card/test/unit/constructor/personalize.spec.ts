import {
  flush,
  fillNames,
  profileCases,
  renderPage,
  resetPageState
} from './constructor-fixtures';

type Page = Awaited<ReturnType<typeof renderPage>>;

const stepOf = (wrapper: Page) => (wrapper.vm as any).step as number;
const next = async (wrapper: Page) => {
  await wrapper.find('[data-next]').trigger('click');
  await flush();
};
const errors = (wrapper: Page) => wrapper.findAll('.constructor-personal .sf-input__error-message').wrappers.map(error => error.text()).filter(Boolean);

describe.each(profileCases)('Gift card constructor page: Personalize: %s', (_name, profile) => {
  beforeEach(resetPageState);

  it('keeps the buyer on Personalize and moves to the first missing name', async () => {
    const wrapper = await renderPage(profile);
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await next(wrapper);
    expect(stepOf(wrapper)).toBe(1);
    expect(errors(wrapper)).toHaveLength(2);
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('#constructor-recipient').element.closest('._form-field'));
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await next(wrapper);
    expect(stepOf(wrapper)).toBe(1);
    expect(errors(wrapper)).toHaveLength(1);
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('#constructor-sender').element.closest('._form-field'));
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('rejects names of only spaces', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper, '   ', ' ');
    await next(wrapper);
    expect(stepOf(wrapper)).toBe(1);
    wrapper.destroy();
  });

  it('continues with valid names alone, without a message or any email', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper);
    await next(wrapper);
    expect(stepOf(wrapper)).toBe(2);
    expect(wrapper.find('#constructor-email').exists()).toBe(false);
    expect(wrapper.find('#constructor-buyer-email').exists()).toBe(false);
    wrapper.destroy();
  });

  it('limits the message to 240 characters and counts them', async () => {
    const wrapper = await renderPage(profile);
    expect(wrapper.find('#constructor-message').attributes('maxlength')).toBe('240');
    expect(wrapper.find('.constructor-personal').text()).toContain('0 / 240');
    await wrapper.find('#constructor-message').setValue('x'.repeat(240));
    expect(wrapper.find('.constructor-personal').text()).toContain('240 / 240');
    wrapper.destroy();
  });

  it('keeps the typed text when moving on, going back and returning', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper);
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    await next(wrapper);
    await wrapper.find('._back').trigger('click');
    await flush();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam');
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('Merry Christmas');
    wrapper.destroy();
  });

  it('suggests the general message example before any product or amount is chosen', async () => {
    const wrapper = await renderPage(profile);
    const placeholder = wrapper.find('#constructor-message').attributes('placeholder');
    expect(placeholder).toMatch(/what you (create|choose)\./);
    expect(placeholder).not.toMatch(/draw|photo/);
    wrapper.destroy();
  });
});
