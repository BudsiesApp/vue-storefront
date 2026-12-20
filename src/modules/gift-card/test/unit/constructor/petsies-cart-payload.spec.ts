import {
  mockDispatch,
  chooseRadio,
  renderPage,
  resetPageState,
  profiles
} from './constructor-fixtures';

describe('Petsies Gift card constructor page: cart payload', () => {
  const profile = profiles[0];

  beforeEach(resetPageState);

  it.each([true, false])('prices two Forevers and saves eligible upgrades in display order (weighted: %s)', async weighted => {
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('[name=constructor-popular]').setChecked();
    await wrapper.find('input[value=sneakPeek]').setChecked(false);
    const summary = () => wrapper.find('.constructor-summary').text();
    expect(summary()).toContain('$70.00');
    expect(summary()).toContain('$29.85');
    expect(summary()).toContain('$600.00');
    expect(wrapper.find('._full-price').text()).toBe('Full set: $104.00 per plush');
    if (weighted) {
      await wrapper.find('input[value=toeBeans]').setChecked(false);
      await wrapper.find('input[value=toeBeans]').setChecked();
    } else {
      await wrapper.find('input[value=weightedPlush]').setChecked(false);
      expect(summary()).toContain('$20.00');
      expect(summary()).toContain('$18.95');
      expect(summary()).toContain('$540.00');
    }
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain(weighted ? 'Toe Beans, Weighted Plush' : 'Toe Beans');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await jest.runAllTimersAsync();
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes).toMatchObject({
      am_giftcard_options: { am_giftcard_amount_custom: weighted ? 600 : 540 },
      budsies_gift_card_builder_choices: { quantity: 2, upgrade_codes: weighted ? ['toe_beans', 'weighted_plushies'] : ['toe_beans'] }
    });
    wrapper.destroy();
  });

  it.each([
    ['forevers_16', 'simpleForeversDog_medium', ['sneak_peek'], 33500],
    ['golf_head_covers', 'simpleGolfHeadCoversDog', ['golf_cover_sneak_peek'], 13500],
    ['huggables', 'simplePetsiesHuggables', ['sneak_peek_huggables'], 15500],
    ['pajamas', 'pajamas_short_set', [], 7000],
    ['pet_pillows', 'simplePillow_large', [], 8000],
    ['pet_photo_blankets', 'petsies_blankets_woven_size_50x60', [], 10000]
  ])('submits %s with its variant SKU and only its own upgrade', async (product, sku, upgrades, amount) => {
    const wrapper = await renderPage(profile);
    if (product !== 'forevers_16') {
      await chooseRadio(wrapper, 'product', 'forevers_16');
      await wrapper.find('input[value=toeBeans]').setChecked();
    }
    await chooseRadio(wrapper, 'product', product);
    const sneakPeek = wrapper.find('input[value=sneakPeek]');
    if (sneakPeek.exists()) await sneakPeek.setChecked();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes).toMatchObject({
      am_giftcard_options: { am_giftcard_amount: 0, am_giftcard_amount_custom: amount / 100 },
      budsies_gift_card_builder_choices: { product_sku: sku, quantity: 1, upgrade_codes: upgrades, shipping_country: 'US' }
    });
    wrapper.destroy();
  });
});
