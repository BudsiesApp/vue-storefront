import {
  flush,
  fillNames,
  openDelivery,
  profileCases,
  renderProductPage,
  renderPage,
  resetPageState
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderPage>>;

const panel = (wrapper: Page) => wrapper.find('.constructor-preview-panel');
const previews = (wrapper: Page) => wrapper.findAllComponents({ name: 'ConstructorPreview' });
const props = (preview: ReturnType<typeof previews>['at'] extends (i: number) => infer R ? R : never) => ({
  templateId: preview.props('template').id,
  recipient: preview.props('recipient'),
  sender: preview.props('sender'),
  message: preview.props('message'),
  balance: preview.props('balance')
});

describe.each(profileCases)('Gift card constructor page: card preview and zoom: %s', (_name, profile) => {
  beforeEach(resetPageState);

  it('keeps one live card with its links beside the form on every step', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('._back').trigger('click');
    await flush();
    expect(panel(wrapper).classes()).toContain('-step1');
    expect(panel(wrapper).findAll('._card')).toHaveLength(1);
    expect(panel(wrapper).findAll('._links button').wrappers.map(link => link.text())).toEqual(['View larger']);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(panel(wrapper).classes()).toContain('-step2');
    expect(panel(wrapper).findAll('._links button').wrappers.map(link => link.text()))
      .toEqual(['View larger', 'Edit card', 'How to print your card']);
    await wrapper.find('[data-bar-action]').trigger('click');
    await flush();
    expect(panel(wrapper).classes()).toContain('-step3');
    expect(wrapper.findAll('.constructor-preview-panel')).toHaveLength(1);
    expect(panel(wrapper).find('._for').text()).toBe('For Alex');
    wrapper.destroy();
  });

  it('shows the same design, text and value in the enlarged card and zooms within its limits', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const wrapper = await renderPage(profile, host);
    await fillNames(wrapper);
    const long = 'Wishing you the happiest holidays. '.repeat(6).trim().slice(0, 240);
    await wrapper.find('#constructor-message').setValue(long);
    expect(previews(wrapper)).toHaveLength(1);
    await panel(wrapper).find('[data-view-larger]').trigger('click');
    expect(previews(wrapper)).toHaveLength(2);
    expect(props(previews(wrapper).at(1))).toEqual(props(previews(wrapper).at(0)));
    expect(previews(wrapper).at(1).props('message')).toBe(long);
    const canvas = () => wrapper.find('.constructor-card-zoom ._pane > ._canvas').attributes('style');
    expect(canvas()).toContain('width: 100%');
    await wrapper.find('button[aria-label="Zoom in"]').trigger('click');
    expect(canvas()).toContain('width: 150%');
    for (let step = 0; step < 8; step++) await wrapper.find('button[aria-label="Zoom in"]').trigger('click');
    expect(canvas()).toContain('width: 400%');
    expect(wrapper.find('button[aria-label="Zoom in"]').attributes('disabled')).toBe('disabled');
    await wrapper.findAll('.constructor-card-zoom ._zoom-bar button').at(2).trigger('click');
    expect(canvas()).toContain('width: 100%');
    expect(wrapper.find('button[aria-label="Zoom out"]').attributes('disabled')).toBe('disabled');
    wrapper.destroy();
    host.remove();
  });

  it('opens from the card with the keyboard and returns focus and inputs when closed', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const wrapper = await renderPage(profile, host);
    await fillNames(wrapper);
    const card = panel(wrapper).find('._card');
    (card.element as HTMLElement).focus();
    await card.trigger('keydown', { key: 'Enter' });
    expect(previews(wrapper)).toHaveLength(2);
    wrapper.findComponent({ name: 'ConstructorCardZoom' }).findComponent({ name: 'SfModal' }).vm.$emit('close');
    await Vue.nextTick();
    await Vue.nextTick();
    expect(previews(wrapper)).toHaveLength(1);
    expect(document.activeElement).toBe(card.element);
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    wrapper.destroy();
    host.remove();
  });

  it('opens the same enlarged card from Delivery', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await panel(wrapper).find('[data-view-larger]').trigger('click');
    expect(previews(wrapper)).toHaveLength(2);
    expect(previews(wrapper).at(1).props('balance')).toBe(previews(wrapper).at(0).props('balance'));
    wrapper.destroy();
  });
});
