import {
  mockDispatch,
  mockGetters,
  destinationField,
  destinationMatches,
  dismissDestination,
  searchDestination,
  selectValue,
  renderProductPage,
  resetPageState,
  profileCases
} from './constructor-fixtures';
import Vue from 'vue';

const pair = (goodsTaxRate: number, shippingTaxRate: number) => ({ goodsTaxRate, shippingTaxRate });
const newYork = 43;
const loadRequests = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');
const clickMatch = async (wrapper: Awaited<ReturnType<typeof renderProductPage>>, name: string, text: string) => {
  await destinationField(wrapper, name)?.findAll('.multiselect__element .multiselect__option').wrappers
    .find(option => option.text() === text)?.trigger('click');
  await Vue.nextTick();
};

describe.each(profileCases)('Gift card constructor page: searchable destinations: %s', (_name, profile) => {
  beforeEach(() => {
    resetPageState();
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], `${profile.shippingSku}:US`, {
      status: 'loaded',
      rates: {
        ...pair(11.75, 11.75),
        regionTaxRates: { [newYork]: pair(8, 8) },
        prices: { 1: 1595, 2: 2290, 3: 2985, 4: 3580, 5: 4175 }
      }
    });
  });

  it('filters the country by part of its name, ignoring case, and applies only a listed choice', async () => {
    const wrapper = await renderProductPage(profile);
    await searchDestination(wrapper, 'constructor-country', 'nAd');
    expect(destinationMatches(wrapper, 'constructor-country')).toContain('Canada');
    expect(destinationMatches(wrapper, 'constructor-country')).not.toContain('United States');
    expect((wrapper.vm as any).country).toBe('US');
    await clickMatch(wrapper, 'constructor-country', 'Canada');
    expect((wrapper.vm as any).country).toBe('CA');
    expect(destinationField(wrapper, 'constructor-state')).toBeUndefined();
    wrapper.destroy();
  });

  it('filters the state by name or code and values the gift with the chosen region', async () => {
    const wrapper = await renderProductPage(profile);
    await searchDestination(wrapper, 'constructor-state', 'yOr');
    expect(destinationMatches(wrapper, 'constructor-state')).toContain('New York');
    await searchDestination(wrapper, 'constructor-state', 'ny');
    expect(destinationMatches(wrapper, 'constructor-state')).toContain('New York');
    expect((wrapper.vm as any).amount).toBe(17500);
    await clickMatch(wrapper, 'constructor-state', 'New York');
    expect((wrapper.vm as any).usState).toBe(String(newYork));
    expect(wrapper.find('._shipping').text()).toContain(profile.config.shippingDisplay === 'separate' ? 'Shipping to New York' : 'Shipping & taxes to New York');
    expect(wrapper.find('._shipping').text()).toContain(profile.config.shippingDisplay === 'separate' ? 'Estimated taxes to New York' : 'Shipping & taxes to New York');
    expect((wrapper.vm as any).amount).toBe(17000);
    wrapper.destroy();
  });

  it('keeps the selection, value and requests when unmatched text is dismissed', async () => {
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-state', String(newYork));
    const requests = loadRequests().length;
    for (const name of ['constructor-country', 'constructor-state']) {
      await searchDestination(wrapper, name, 'qqqq');
      expect(destinationMatches(wrapper, name)).toEqual([]);
      expect((wrapper.vm as any).amount).toBe(17000);
      await dismissDestination(wrapper, name);
    }
    expect((wrapper.vm as any).country).toBe('US');
    expect((wrapper.vm as any).usState).toBe(String(newYork));
    expect((wrapper.vm as any).amount).toBe(17000);
    expect(loadRequests()).toHaveLength(requests);
    expect(destinationMatches(wrapper, 'constructor-state')[0]).toBe("I don't know");
    wrapper.destroy();
  });
});
