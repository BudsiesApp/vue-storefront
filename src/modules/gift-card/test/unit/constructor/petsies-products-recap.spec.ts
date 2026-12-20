import {
  mockDispatch,
  mockProducts,
  mockGetters,
  mockSettings,
  selectField,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';
import Vue from 'vue';

describe('Petsies gift card constructor: products, recap and delivery', () => {
  const profile = profiles[0];

  beforeEach(resetPageState);

  it('shows eight product cards in two groups with only current variant prices', async () => {
    const wrapper = await renderPage(profile);
    const selection = wrapper.find('.constructor-selection');
    const groups = selection.findAll('._products-group');
    expect(groups.wrappers.map(group => group.findAll('._product-option').length)).toEqual([4, 4]);
    expect(groups.at(1).find('._other-title').text()).toBe('Looking for something different?');
    expect(groups.at(0).find('._other-title').exists()).toBe(false);
    expect(selection.findAll('._product-name').wrappers.map(name => name.text())).toEqual([
      'Forevers 10"', 'Forevers 16"', 'Forevers 24"', 'Huggables', 'Golf Head Covers',
      'Pajamas', 'Pet Pillows', 'Pet Photo Blankets'
    ]);
    expect(selection.findAll('._product-variant').wrappers.map(name => name.text())).toEqual([
      'Short Shirt & Shorts set', '18"', 'Woven 50" × 60"'
    ]);
    expect(selection.findAll('._product-price').wrappers.map(price => price.text())).toEqual([
      '$139.00', '$249.00', '$369.00', '$129.95', '$79.00', '$59.00', '$69.00', '$89.00'
    ]);
    expect(selection.findAll('._product-caption').wrappers.slice(0, 3).map(caption => caption.text())).toEqual([
      'Best for small pets & taking everywhere!', 'A great size for all pets!', 'Great for larger pets & bigger hugs!'
    ]);
    expect(selection.findAll('._product-image img').wrappers.slice(0, 3).map(image => image.attributes('src'))).toEqual([
      '/assets/giftcards/forevers/10.webp', '/assets/giftcards/forevers/16.webp', '/assets/giftcards/forevers/24.webp'
    ]);
    expect(selection.findAll('._product-image').wrappers.map(image => image.classes('-transparent'))).toEqual(
      [true, true, true]
    );
    expect(selection.findAll('._product-badge').wrappers.map(badge => badge.text())).toEqual(['Most Popular']);
    expect(selection.findAll('._product-option').at(1).find('._product-badge').exists()).toBe(true);
    const blocks = selection.findAll('._block');
    expect(blocks.at(0).find('._question').text()).toBe('Is this gift for someone who has lost a pet?');
    expect(blocks.at(1).find('._question').text()).toBe('Already have a budget in mind?');
    expect(blocks.at(1).find('._help').text()).toBe('Choose your own gift card amount.');
    expect(blocks.at(1).findAll('._amounts button').wrappers.map(button => button.text())).toEqual(['$50', '$100', '$150', 'Other amount']);
    expect(blocks.at(2).find('._question').text()).toBe('Not sure how much to give?');
    expect(blocks.at(2).find('._help').text().replace(/\s+/g, ' ')).toBe('Use our calculator to find out. Your friend can still choose anything they love at mypetsies.com.');
    expect(blocks.at(2).findAll('._product-option')).toHaveLength(8);
    expect(selection.text()).not.toContain('Prefer to choose your own amount?');
    expect(selection.text()).not.toContain('No pet photos needed');
    expect(selection.find('del').exists()).toBe(false);
    expect(selection.findAll('._product-option.sf-radio--is-active')).toHaveLength(0);
    wrapper.destroy();
  });


  it('prices each Forevers size and fixed variant separately and keeps the other choices', async () => {
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await chooseRadio(wrapper, 'product', 'forevers_24');
    expect((wrapper.vm as any).amount).toBe(78000);
    expect((wrapper.vm as any).quantity).toBe(2);
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    expect(wrapper.find('.constructor-summary').text()).toContain('2 × Forevers 24"');
    await chooseRadio(wrapper, 'product', 'pajamas');
    expect(wrapper.find('.constructor-summary').text()).toContain('2 × Pajamas · Short Shirt & Shorts set');
    expect(wrapper.find('.constructor-summary').text()).toContain('$59.00 each');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/plush|Sneak/);
    wrapper.destroy();
  });

  it('blocks Christmas for a recipient zone already past Dec 25 while another zone is still before delivery time', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      ...mockSettings,
      timezones: [
        { value: 'Pacific/Auckland', label: 'New Zealand time' },
        { value: 'America/Los_Angeles', label: 'Pacific time' }
      ]
    });
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-25T14:00:00Z'));
    const wrapper = await renderProductPage(profile);
    try {
      await wrapper.find('[data-next]').trigger('click');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'Pacific/Auckland');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      await Vue.nextTick();
      expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
      expect(wrapper.find('.constructor-delivery [role=alert]').text()).toContain('Christmas delivery is no longer available');
      await selectValue(wrapper, 'constructor-timezone', 'America/Los_Angeles');
      await Vue.nextTick();
      expect(wrapper.find('.constructor-delivery [role=alert]').exists()).toBe(false);
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      await Vue.nextTick();
      expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });


  it('updates the recap, recipient copy and placeholders while retaining choices', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
    expect(wrapper.find('._heading ._step.-done').exists()).toBe(true);
    const mini = () => wrapper.find('.constructor-mini-summary');
    const placeholder = () => wrapper.find('#constructor-message').attributes('placeholder');
    expect(mini().find('._recap strong').text()).toBe('Calculated for:');
    expect(mini().find('._title').text()).toBe('1 Forevers 10" · no upgrades');
    expect(mini().find('._value-amount').text()).toBe('$155.00');
    expect(mini().find('._balance').text()).toContain('They can spend the full amount on anything at mypetsies.com.');
    expect(placeholder()).toBe("Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!");
    expect(wrapper.find('._preview-label').exists()).toBe(false);
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should they get it?');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(mini().find('._balance').text()).toContain('Alex can spend the full amount on anything at mypetsies.com.');
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should Alex get it?');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(wrapper.find('.constructor-delivery').text()).toContain("Alex's time zone");
    expect(wrapper.find('._heading button._back').exists()).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe('2 Forevers 10" · Sneak Peek + Design Guarantee');
    expect((wrapper.find('input[name=delivery][value=christmas]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', 'huggables');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe('2 Huggables · Sneak Peek');
    wrapper.destroy();
  });


  it('names a fixed variant in the recap and keeps the typed message while the example follows the choice', async () => {
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', 'pet_photo_blankets');
    await wrapper.find('[data-next]').trigger('click');
    const placeholder = "Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!";
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toBe(placeholder);
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('1 Pet Photo Blanket · woven 50" × 60"');
    await wrapper.find('#constructor-message').setValue('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('2 Pet Photo Blankets · woven 50" × 60"');
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toBe("Merry Christmas, sweetie! Can't wait to see what you choose. Love you!");
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    expect(wrapper.find('.constructor-mini-summary').text()).not.toMatch(/plush/i);
    wrapper.destroy();
  });
});
