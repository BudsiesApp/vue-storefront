import {
  mockDispatch,
  mockProducts,
  mockGetters,
  chooseRadio,
  renderPage,
  renderAmountPage,
  fillNames,
  flush,
  resetPageState,
  profiles,
  openDelivery
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderPage>>;

const stepOf = (wrapper: Page) => (wrapper.vm as any).step as number;
/** Sets the memorial checkbox on Personalize, going back from Amount and returning when needed. */
const answer = async (wrapper: Page, value: 'yes' | 'no') => {
  const onAmount = stepOf(wrapper) === 2;
  if (onAmount) {
    await wrapper.find('._back').trigger('click');
    await flush();
  }
  await wrapper.find('input[name=constructor-memorial]').setChecked(value === 'yes');
  await Vue.nextTick();
  if (onAmount) {
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await Vue.nextTick();
  }
};
const checkedAnswer = (wrapper: Page) =>
  wrapper.findAll('input[name=constructor-memorial]').wrappers.filter(input => (input.element as HTMLInputElement).checked)
    .map(() => 'yes');
const upgradeNames = (wrapper: Page) => wrapper.findAll('.constructor-upgrades ._upgrade-name').wrappers.map(name => name.text());
const switches = (wrapper: Page) =>
  wrapper.findAll('.constructor-upgrades input[name=constructor-upgrades]').wrappers.map(input => (input.element as HTMLInputElement).checked);
const popular = (wrapper: Page) => wrapper.find('[name=constructor-popular]');
const count = (wrapper: Page) => wrapper.find('.constructor-upgrades ._count').text();
const preference = (wrapper: Page, value: string) => wrapper.find(`input[value=${value}]`);
// The estimate rounds up to the next $5, so a change of $X moves it by less than $X plus one step.
const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(500);
const submit = async (wrapper: Page) => {
  await openDelivery(wrapper);
  await wrapper.find('#constructor-email').setValue('alex@example.com');
  await wrapper.find('[data-submit]').trigger('click');
  await new Promise(resolve => setTimeout(resolve, 0));
  return mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem')[1].productToAdd.product_option.extension_attributes;
};
const designs = (ids: [number, string, boolean?][]) => ({
  ...mockProducts,
  am_gift_card: {
    ...mockProducts.am_gift_card,
    gift_card_images_data: ids.map(([id, title, memorial]) => ({
      id, title, image_path: '/card.png', width: 580, height: 387, elements: [], ...(memorial === undefined ? {} : { is_memorial: memorial })
    }))
  }
});

describe('Petsies Gift card constructor page: memorial answer', () => {
  const profile = profiles[0];

  beforeEach(resetPageState);

  it('leaves the gift empty after checking the box and preserves the answer when returning', async () => {
    const wrapper = await renderPage(profile);
    await answer(wrapper, 'yes');
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(2);
    expect(wrapper.findAll('input[name=product]:checked')).toHaveLength(0);
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('—');
    await wrapper.findAll('._amounts button').at(1).trigger('click');
    await openDelivery(wrapper);
    await wrapper.find('._back').trigger('click');
    await wrapper.find('._back').trigger('click');
    expect(checkedAnswer(wrapper)).toEqual(['yes']);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(wrapper.findAll('._amounts button').at(1).attributes('aria-pressed')).toBe('true');
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('$100.00');
    wrapper.destroy();
  });

  it('offers the checkbox with the designs on Personalize, unchecked, and none on Amount', async () => {
    const wrapper = await renderPage(profile);
    const box = wrapper.find('.constructor-designs ._memorial');
    expect(box.text()).toContain('Show memorial-friendly designs first');
    expect(box.text()).toContain('We’ll also show relevant memorial upgrades.');
    expect(box.find('input[type=checkbox]').attributes('name')).toBe('constructor-memorial');
    expect(checkedAnswer(wrapper)).toEqual([]);
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(wrapper.find('input[name=constructor-memorial]').exists()).toBe(false);
    expect(wrapper.find('.constructor-selection').text()).not.toContain('lost a pet');
    wrapper.destroy();
  });

  it('keeps one answer across products without keepsakes, amount paths, steps and a switch between answers', async () => {
    const wrapper = await renderAmountPage(profile);
    await answer(wrapper, 'yes');
    for (const id of ['pajamas', 'golf_head_covers', 'forevers_24']) {
      await chooseRadio(wrapper, 'product', id);
      expect((wrapper.vm as any).memorialAnswer).toBe('yes');
    }
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    expect((wrapper.vm as any).memorialAnswer).toBe('yes');
    await openDelivery(wrapper);
    await wrapper.find('[data-edit]').trigger('click');
    await answer(wrapper, 'no');
    expect((wrapper.vm as any).memorialAnswer).toBe('unanswered');
    await answer(wrapper, 'yes');
    expect((wrapper.vm as any).memorialAnswer).toBe('yes');
    wrapper.destroy();
  });

  it('adds Memory Pocket then Heartbeat Sound Insert to the single Forevers list without a heading or extra line', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_24');
    expect(upgradeNames(wrapper)).toEqual(['sneak_peek', 'toe_beans', 'weighted_plushies'].map(() => expect.any(String)));
    const before = wrapper.find('.constructor-upgrades').text();
    await answer(wrapper, 'yes');
    expect(upgradeNames(wrapper)).toEqual(['Sneak Peek + Design Guarantee', 'Toe Beans', 'Weighted Plush', 'Memory Pocket', 'Heartbeat Sound Insert']);
    expect(wrapper.findAll('.constructor-upgrades')).toHaveLength(1);
    expect(wrapper.findAll('.constructor-upgrades ._question')).toHaveLength(1);
    expect(wrapper.find('.constructor-upgrades').text().replace(before, '')).not.toMatch(/memorial|lost a pet|keepsake(?!\.)/i);
    const descriptions = wrapper.findAll('.constructor-upgrades ._upgrade-description').wrappers.map(description => description.text());
    expect(descriptions.slice(-2)).toEqual([
      'A small pocket sewn into their plush to hold a keepsake.',
      'A sound insert that gives their plush a gentle heartbeat.'
    ]);
    expect(switches(wrapper)).toEqual([false, false, false, false, false]);
    expect(wrapper.find('._full-price').text()).toBe('Full set: $132.00 per plush');
    wrapper.destroy();
  });

  it('offers exactly Sneak Peek, Weighted Plush and Heartbeat Sound Insert on Huggables and nothing extra elsewhere', async () => {
    const wrapper = await renderAmountPage(profile);
    await answer(wrapper, 'yes');
    await chooseRadio(wrapper, 'product', 'huggables');
    expect(upgradeNames(wrapper)).toEqual(['Sneak Peek', 'Weighted Plush', 'Heartbeat Sound Insert']);
    await chooseRadio(wrapper, 'product', 'golf_head_covers');
    expect(upgradeNames(wrapper)).toEqual(['Sneak Peek']);
    await chooseRadio(wrapper, 'product', 'pet_pillows');
    expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    wrapper.destroy();
  });

  it('adds nothing by answering, then switches and prices each keepsake independently and combined', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    const amount = () => (wrapper.vm as any).amount;
    const base = amount();
    await answer(wrapper, 'yes');
    expect(amount()).toBe(base);
    await preference(wrapper, 'memoryPocket').setChecked();
    near(amount() - base, 1500);
    await preference(wrapper, 'heartbeatInsert').setChecked();
    near(amount() - base, 2800);
    expect(count(wrapper)).toBe('2 of 5 selected');
    expect(wrapper.find('.constructor-summary').text()).toContain('$28.00');
    await preference(wrapper, 'memoryPocket').setChecked(false);
    near(amount() - base, 1300);
    await preference(wrapper, 'weightedPlush').setChecked();
    expect(wrapper.find('.constructor-summary').text()).toContain('$38.00');
    wrapper.destroy();
  });

  it('turns a regular shortcut into an unchecked expanded set without changing the estimate, then selects the full set once', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    await popular(wrapper).setChecked();
    const amount = () => (wrapper.vm as any).amount;
    const regular = amount();
    expect(switches(wrapper)).toEqual([true, true, true]);
    await answer(wrapper, 'yes');
    expect(amount()).toBe(regular);
    expect((popular(wrapper).element as HTMLInputElement).checked).toBe(false);
    expect(count(wrapper)).toBe('3 of 5 selected');
    expect(wrapper.find('._full-price').text()).toBe('Full set: $132.00 per plush');
    await popular(wrapper).setChecked();
    expect(switches(wrapper)).toEqual([true, true, true, true, true]);
    near(amount() - regular, 2800);
    const full = amount();
    await preference(wrapper, 'memoryPocket').setChecked(false);
    expect((popular(wrapper).element as HTMLInputElement).checked).toBe(false);
    near(amount() - regular, 1300);
    await preference(wrapper, 'memoryPocket').setChecked();
    expect((popular(wrapper).element as HTMLInputElement).checked).toBe(true);
    expect(amount()).toBe(full);
    wrapper.destroy();
  });

  it('removes only memorial preferences on No, including hidden ones, and a later Yes does not bring them back', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    const amount = () => (wrapper.vm as any).amount;
    const regular = amount();
    await preference(wrapper, 'weightedPlush').setChecked();
    const withWeighted = amount();
    await answer(wrapper, 'yes');
    await popular(wrapper).setChecked();
    await chooseRadio(wrapper, 'product', 'pajamas');
    await answer(wrapper, 'no');
    await chooseRadio(wrapper, 'product', 'forevers_16');
    expect(upgradeNames(wrapper)).toHaveLength(3);
    expect(switches(wrapper)).toEqual([true, true, true]);
    expect(amount()).toBeGreaterThan(withWeighted);
    await answer(wrapper, 'yes');
    expect(switches(wrapper)).toEqual([true, true, true, false, false]);
    expect(regular).toBeLessThan(amount());
    await preference(wrapper, 'heartbeatInsert').setChecked();
    await answer(wrapper, 'no');
    expect((wrapper.vm as any).preferences).toEqual(expect.not.arrayContaining(['memoryPocket', 'heartbeatInsert']));
    expect((wrapper.vm as any).preferences).toEqual(expect.arrayContaining(['sneakPeek', 'toeBeans', 'weightedPlush']));
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/Heartbeat|Memory/);
    wrapper.destroy();
  });

  it('removes a keepsake from the estimate when the box is unchecked', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'huggables');
    const amount = () => (wrapper.vm as any).amount;
    const base = amount();
    expect(upgradeNames(wrapper)).toEqual(['Sneak Peek', 'Weighted Plush']);
    await answer(wrapper, 'yes');
    await preference(wrapper, 'heartbeatInsert').setChecked();
    expect((wrapper.vm as any).upgradesEnabled).toBe(true);
    expect(wrapper.find('.constructor-summary').text()).toContain('$13.00');
    await answer(wrapper, 'no');
    expect((wrapper.vm as any).upgradesEnabled).toBe(false);
    expect(amount()).toBe(base);
    expect(upgradeNames(wrapper)).toEqual(['Sneak Peek', 'Weighted Plush']);
    wrapper.destroy();
  });

  it.each([
    [undefined, 'unanswered'],
    ['yes', 'yes']
  ] as const)('sends %s as %s with a calculated gift and its upgrade codes, using each active keepsake once', async (choice, sent) => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    if (choice) await answer(wrapper, choice);
    if (choice === 'yes') await popular(wrapper).setChecked();
    const attributes = await submit(wrapper);
    expect(attributes.budsies_gift_card_memorial_answer).toBe(sent);
    expect(attributes.budsies_gift_card_builder_choices.upgrade_codes).toEqual(
      choice === 'yes' ? ['sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert'] : []
    );
    wrapper.destroy();
  });

  it('sends a checked box without upgrades and an unchecked one with exact preset and custom amounts and only the email choice', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 25, am_open_amount_max: 500 }
    };
    for (const [choice, sent] of [['yes', 'yes'], [undefined, 'unanswered']] as const) {
      for (const amount of ['preset', 'other']) {
        mockDispatch.mockReset().mockResolvedValue({});
        const wrapper = await renderAmountPage(profile);
        if (choice) await answer(wrapper, choice);
        if (amount === 'preset') {
          await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
        } else {
          await wrapper.find('.constructor-selection ._amounts button:last-of-type').trigger('click');
          await wrapper.find('#constructor-custom-amount').setValue('85');
        }
        const attributes = await submit(wrapper);
        expect(attributes.budsies_gift_card_memorial_answer).toBe(sent);
        expect(attributes.am_giftcard_options.am_giftcard_amount_custom).toBe(amount === 'preset' ? 100 : 85);
        expect(attributes.budsies_gift_card_builder_choices).toEqual({ email_to: 'recipient' });
        wrapper.destroy();
      }
    }
  });

  it('sends the answer for a product without upgrades together with its empty upgrade list', async () => {
    const wrapper = await renderAmountPage(profile);
    await answer(wrapper, 'yes');
    await chooseRadio(wrapper, 'product', 'pajamas');
    const attributes = await submit(wrapper);
    expect(attributes.budsies_gift_card_memorial_answer).toBe('yes');
    expect(attributes.budsies_gift_card_builder_choices.upgrade_codes).toEqual([]);
    wrapper.destroy();
  });

  it('recalculates the Delivery estimate after a direct card edit changes the memorial selection', async () => {
    const wrapper = await renderAmountPage(profile);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    await answer(wrapper, 'yes');
    await preference(wrapper, 'memoryPocket').setChecked();
    const withKeepsake = (wrapper.vm as any).amount;
    await openDelivery(wrapper);
    const mini = () => wrapper.find('.constructor-mini-summary');
    expect(mini().text()).toContain('Memory Pocket');
    await wrapper.find('[data-edit-card]').trigger('click');
    await flush();
    await wrapper.find('input[name=constructor-memorial]').setChecked(false);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(3);
    expect((wrapper.vm as any).amount).toBeLessThan(withKeepsake);
    expect(mini().text()).not.toContain('Memory Pocket');
    expect(mini().find('._value-amount').text()).toBe('$' + ((wrapper.vm as any).amount / 100).toFixed(2));
    await wrapper.find('[data-edit-card]').trigger('click');
    await flush();
    await wrapper.find('input[name=constructor-memorial]').setChecked(true);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(mini().text()).not.toContain('Memory Pocket');
    expect((wrapper.vm as any).amount).toBeLessThan(withKeepsake);
    wrapper.destroy();
  });

  describe('design selection', () => {
    const interleaved = () => {
      mockGetters['product/getProductBySkuDictionary'] = designs([
        [1, 'A Holiday'], [2, 'B Memorial', true], [3, 'C Everyday', false], [4, 'D Memorial', true], [5, 'E Plain']
      ]);
    };
    const original = ['A Holiday', 'B Memorial', 'C Everyday', 'D Memorial', 'E Plain'];
    const memorialFirst = ['B Memorial', 'D Memorial', 'A Holiday', 'C Everyday', 'E Plain'];
    const shown = (wrapper: Page) => wrapper.findAll('.constructor-designs ._design-title').wrappers.map(title => title.text());
    // Every card preview on the page, whichever of them is visible in the current state, shows the same design.
    const previewed = (wrapper: Page) =>
      [...new Set(wrapper.findAllComponents({ name: 'ConstructorPreview' }).wrappers.map(preview => preview.props('template').id))];
    const checkedDesign = (wrapper: Page) =>
      wrapper.findAll('input[name=design]').wrappers.filter(input => (input.element as HTMLInputElement).checked)
        .map(input => (input.element as HTMLInputElement).value);
    const submittedDesign = async (wrapper: Page) => {
      await fillNames(wrapper);
      await wrapper.find('[data-next]').trigger('click');
      await flush();
      await wrapper.findAll('._amounts button').at(2).trigger('click');
      await openDelivery(wrapper);
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      return mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem')[1].productToAdd.product_option
        .extension_attributes.am_giftcard_options.am_giftcard_image;
    };

    it('follows the checkbox in the preview, the picker and the submitted card until a design is picked', async () => {
      interleaved();
      const wrapper = await renderPage(profile);
      expect(previewed(wrapper)).toEqual([1]);
      expect(shown(wrapper)).toEqual(original);
      await answer(wrapper, 'yes');
      expect(previewed(wrapper)).toEqual([2]);
      expect(shown(wrapper)).toEqual(memorialFirst);
      expect(checkedDesign(wrapper)).toEqual(['2']);
      await answer(wrapper, 'no');
      expect(previewed(wrapper)).toEqual([1]);
      expect(shown(wrapper)).toEqual(original);
      expect(checkedDesign(wrapper)).toEqual(['1']);
      await answer(wrapper, 'yes');
      expect(await submittedDesign(wrapper)).toBe(2);
      wrapper.destroy();
    });

    it('keeps selection and order when no design is marked', async () => {
      mockGetters['product/getProductBySkuDictionary'] = designs([[1, 'A'], [2, 'B', false], [3, 'C']]);
      const wrapper = await renderPage(profile);
      await answer(wrapper, 'yes');
      expect(previewed(wrapper)).toEqual([1]);
      expect(shown(wrapper)).toEqual(['A', 'B', 'C']);
      expect(checkedDesign(wrapper)).toEqual(['1']);
      wrapper.destroy();
    });

    it('keeps the automatically selected design once it is activated, even though it is already selected', async () => {
      interleaved();
      const wrapper = await renderPage(profile);
      await answer(wrapper, 'yes');
      await wrapper.find('input[name=design][value="2"]').trigger('click');
      await answer(wrapper, 'no');
      expect(previewed(wrapper)).toEqual([2]);
      expect(shown(wrapper)).toEqual(original);
      expect(checkedDesign(wrapper)).toEqual(['2']);
      expect(await submittedDesign(wrapper)).toBe(2);
      wrapper.destroy();
    });

    it('keeps the automatically selected design when Space activates it without a click', async () => {
      interleaved();
      const wrapper = await renderPage(profile);
      await answer(wrapper, 'yes');
      await wrapper.find('input[name=design][value="2"]').trigger('keyup', { key: ' ', code: 'Space' });
      await answer(wrapper, 'no');
      expect(previewed(wrapper)).toEqual([2]);
      wrapper.destroy();
    });

    it('leaves the selection automatic when a design radio is only focused', async () => {
      interleaved();
      const wrapper = await renderPage(profile);
      await answer(wrapper, 'yes');
      await wrapper.find('input[name=design][value="2"]').trigger('focus');
      await answer(wrapper, 'no');
      expect(previewed(wrapper)).toEqual([1]);
      wrapper.destroy();
    });

    it('keeps another picked design through later answers and on to the cart', async () => {
      interleaved();
      const wrapper = await renderPage(profile);
      await answer(wrapper, 'yes');
      await chooseRadio(wrapper, 'design', '3');
      for (const choice of ['no', 'yes'] as const) {
        await answer(wrapper, choice);
        expect(previewed(wrapper)).toEqual([3]);
        expect(checkedDesign(wrapper)).toEqual(['3']);
      }
      expect(shown(wrapper)).toEqual(memorialFirst);
      expect(await submittedDesign(wrapper)).toBe(3);
      wrapper.destroy();
    });
  });
});
