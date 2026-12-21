import {
  mockDispatch,
  mockRoute,
  chooseRadio,
  renderPage,
  renderProductPage,
  fillNames,
  flush,
  pressBar,
  chooseDelivery,
  resetPageState,
  profileCases
} from './constructor-fixtures';

describe.each(profileCases)('Gift card constructor page: three-step flow: %s', (_name, profile) => {
  beforeEach(resetPageState);

  const stepOf = (wrapper: { vm: unknown }) => (wrapper.vm as any).step as number;
  const submitted = () => mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem')[1].productToAdd
    .product_option.extension_attributes;

  it('starts on Personalize, requires both names and keeps the indicator for finished steps only', async () => {
    const wrapper = await renderPage(profile);
    expect(stepOf(wrapper)).toBe(1);
    expect(wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'))).toEqual(['disabled', 'disabled', 'disabled']);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(1);
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(2);
    const buttons = wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'));
    expect(buttons).toEqual([undefined, 'disabled', 'disabled']);
    wrapper.destroy();
  });

  it('moves to finished steps from the indicator and returns straight to Delivery after a card edit', async () => {
    const wrapper = await renderProductPage(profile);
    const disabled = () => wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'));
    await pressBar(wrapper);
    expect(stepOf(wrapper)).toBe(3);
    expect(disabled()).toEqual([undefined, undefined, 'disabled']);
    await wrapper.find('[data-step="2"]').trigger('click');
    expect(stepOf(wrapper)).toBe(2);
    expect(disabled()).toEqual([undefined, 'disabled', 'disabled']);
    await pressBar(wrapper);
    await wrapper.find('[data-step="1"]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(1);
    expect(disabled()).toEqual(['disabled', 'disabled', undefined]);
    await wrapper.find('#constructor-recipient').setValue('Maya');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(3);
    expect(wrapper.find('.constructor-preview-panel').text()).toContain('For Maya');
    wrapper.destroy();
  });

  it('shows exactly one printing guide link on every step and opens the same guide', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('._back').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(1);
    const links = () => wrapper.findAll('[data-print-guide]');
    expect(links()).toHaveLength(1);
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(links()).toHaveLength(1);
    await links().at(0).trigger('click');
    const guide = wrapper.find('.constructor-print-guide').text();
    expect(guide).toContain('high-resolution 4 × 6 PNG');
    wrapper.destroy();
  });

  it('opens the printing guide on arrival at /giftcards/#printing', async () => {
    mockRoute.hash = '#printing';
    const wrapper = await renderPage(profile);
    await flush();
    expect(wrapper.find('.constructor-print-guide').exists()).toBe(true);
    wrapper.destroy();
  });

  it('sends the card to the buyer by default and to the recipient when chosen', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect((wrapper.find('input[name=constructor-route][value=self]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    expect(submitted().am_giftcard_options.am_giftcard_recipient_email).toBe('buyer@example.com');
    mockDispatch.mockClear();
    await chooseDelivery(wrapper, 'direct');
    await wrapper.find('#constructor-email').setValue('recipient@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    expect(submitted().am_giftcard_options.am_giftcard_recipient_email).toBe('recipient@example.com');
    wrapper.destroy();
  });

  it('adds an amount-only card without builder choices when shipping and tax are excluded', async () => {
    const wrapper = await renderProductPage(profile);
    expect(wrapper.find('._bar-note').text()).toBe('');
    await wrapper.find('input[name=constructor-charges]').setChecked(false);
    await flush();
    expect(wrapper.find('select[name=constructor-country], #constructor-country-label').exists()).toBe(false);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    expect(submitted()).not.toHaveProperty('budsies_gift_card_builder_choices');
    wrapper.destroy();
  });

  it('keeps the destination and charges preference when the buyer excludes and includes them again', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-charges]').setChecked(false);
    await wrapper.find('input[name=constructor-charges]').setChecked(true);
    await flush();
    expect((wrapper.vm as any).country).toBe('US');
    expect((wrapper.vm as any).includeCharges).toBe(true);
    wrapper.destroy();
  });
});
