import Vue from 'vue';
import {
  flush,
  profileCases,
  renderAmountPage,
  renderPage,
  resetPageState
} from './constructor-fixtures';

describe.each(profileCases)('Gift card constructor page: action bar and titles: %s', (_name, profile) => {
  beforeEach(() => {
    resetPageState();
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      callback(0);
      return 0;
    });
  });
  afterEach(() => jest.restoreAllMocks());

  const viewportHeight = () => document.documentElement.clientHeight;
  const placeBar = (wrapper: Awaited<ReturnType<typeof renderPage>>, bottom: number) => {
    jest.spyOn(wrapper.find('._bar').element, 'getBoundingClientRect').mockReturnValue({
      bottom, top: bottom - 72, height: 72, left: 0, right: 0, width: 0, x: 0, y: bottom - 72, toJSON: () => ({})
    });
  };
  const scroll = async () => {
    window.dispatchEvent(new Event('scroll'));
    await Vue.nextTick();
  };

  it('casts a shadow only while the bar floats over content and keeps its top line when docked', async () => {
    const wrapper = await renderAmountPage(profile);
    const bar = wrapper.find('._bar');
    placeBar(wrapper, viewportHeight());
    await scroll();
    expect(bar.classes()).toContain('-floating');
    placeBar(wrapper, viewportHeight() - 200);
    await scroll();
    expect(bar.classes()).not.toContain('-floating');
    placeBar(wrapper, -50);
    await scroll();
    expect(bar.classes()).not.toContain('-floating');
    placeBar(wrapper, viewportHeight());
    await scroll();
    expect(bar.classes()).toContain('-floating');
    wrapper.destroy();
  });

  it('stops following the page once it is destroyed', async () => {
    const remove = jest.spyOn(window, 'removeEventListener');
    const wrapper = await renderAmountPage(profile);
    wrapper.destroy();
    expect(remove.mock.calls.filter(([event]) => event === 'scroll' || event === 'resize')).toHaveLength(2);
    remove.mockRestore();
  });

  it('puts Back beside the title from Amount on, and none on Personalize', async () => {
    const wrapper = await renderPage(profile);
    expect(wrapper.find('._title-row ._back').exists()).toBe(false);
    expect(wrapper.find('._title-row ._step-title').text()).not.toBe('');
    wrapper.destroy();
    const amount = await renderAmountPage(profile);
    const row = Array.from(amount.find('._title-row').element.children);
    expect(row.map(child => child.classList.contains('_back') || child.classList.contains('_step-title'))).toEqual([true, true]);
    expect(row[0].classList.contains('_back')).toBe(true);
    amount.destroy();
  });
});
