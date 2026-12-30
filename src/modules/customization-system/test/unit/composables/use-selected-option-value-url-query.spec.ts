import { Wrapper } from '@vue/test-utils';
import Vue, { defineComponent, ref } from 'vue';

import { mountWithApplicationServices } from '../../../../../../test/unit/utils/application-services';
import { useSelectedOptionValueUrlQuery } from '../../../composables/use-selected-option-value-url-query';

const mockServices = {
  route: {
    query: {}
  },
  router: {
    replace: jest.fn()
  },
  store: {},
  i18n: {
    t: jest.fn()
  }
} as any;

describe('useSelectedOptionValueUrlQuery', () => {
  let wrapper: Wrapper<Vue> | undefined;

  afterEach(() => {
    wrapper?.destroy();
    wrapper = undefined;
    mockServices.router.replace.mockClear();
    mockServices.route = { query: {} };
  });

  it('reads case-insensitive multiple values and removes stale and legacy selections on write', () => {
    mockServices.route.query = {
      customization: 'style.FIRST,style.second,missing.stale',
      front_design: 'old',
      utm_source: 'campaign'
    };
    const merge = jest.fn();
    const TestComponent = defineComponent({
      setup () {
        useSelectedOptionValueUrlQuery(
          ref([{ id: 'style', optionData: { showInUrlQuery: true, sku: 'style', values: [
            { id: '1', sku: 'first' }, { id: '2', sku: 'second' }
          ] } }] as any),
          ref([{ id: '1', sku: 'first' }, { id: '2', sku: 'second' }] as any),
          ref({ style: ['1', '2'] }),
          ref({ sku: 'product' } as any),
          merge,
          jest.fn(() => ({})),
          jest.fn()
        );
        return {};
      },
      template: '<div />'
    });
    wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    expect(merge).toHaveBeenCalledWith([{ customization_id: 'style', value: ['1', '2'] }]);
    expect(mockServices.router.replace).toHaveBeenCalledWith({
      query: { customization: 'style.first,style.second', utm_source: 'campaign' },
      hash: undefined
    }, expect.any(Function));
  });

  it('preselects legacy values on in-app routes and preserves unrelated query data', () => {
    mockServices.route.query = { front_design: 'PAW', utm_source: 'test' };
    const merge = jest.fn();
    const TestComponent = defineComponent({
      setup () {
        const selected = ref<Record<string, string>>({});
        useSelectedOptionValueUrlQuery(
          ref([{ id: 'front', optionData: { showInUrlQuery: true, sku: 'front_design', values: [{ id: 'paw', sku: 'paw' }] } }] as any),
          ref([{ id: 'paw', sku: 'paw' }] as any),
          selected,
          ref({ sku: 'product' } as any),
          (items) => {
            merge(items);
            selected.value.front = 'paw';
          },
          jest.fn(() => ({})),
          jest.fn()
        );
        return {};
      },
      template: '<div />'
    });
    wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    expect(merge).toHaveBeenCalledWith([{ customization_id: 'front', value: 'paw' }]);
    expect(mockServices.router.replace).toHaveBeenCalledWith({
      query: { customization: 'front_design.paw', utm_source: 'test' }, hash: undefined
    }, expect.any(Function));
  });

  it('deduplicates case variants and enforces a single-select design limit', () => {
    mockServices.route.query = {
      customization: 'front_design.phrasePetsiesFoundPaw,front_design.phrasepetsiesfoundpaw,front_design.other'
    };
    const merge = jest.fn();
    const TestComponent = defineComponent({
      setup () {
        const values = [{ id: 'paw', sku: 'phrasePetsiesFoundPaw' }, { id: 'other', sku: 'other' }];
        useSelectedOptionValueUrlQuery(
          ref([{ id: 'front', optionData: { showInUrlQuery: true, sku: 'front_design', maxValuesCount: 1, values } }] as any),
          ref(values as any), ref({}), ref(undefined), merge, jest.fn(() => ({})), jest.fn()
        );
        return {};
      },
      template: '<div />'
    });
    wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    expect(merge).toHaveBeenCalledWith([{ customization_id: 'front', value: 'paw' }]);
  });

  it('deduplicates and limits multiple selections in URL order', () => {
    mockServices.route.query = { customization: 'bad-pair,style.missing,style.first,style.FIRST,style.second,style.third' };
    const merge = jest.fn();
    const TestComponent = defineComponent({
      setup () {
        const values = [{ id: '1', sku: 'first' }, { id: '2', sku: 'second' }, { id: '3', sku: 'third' }];
        useSelectedOptionValueUrlQuery(
          ref([{ id: 'style', optionData: { showInUrlQuery: true, sku: 'style', maxValuesCount: 2, values } }] as any),
          ref(values as any), ref({}), ref(undefined), merge, jest.fn(() => ({})), jest.fn()
        );
        return {};
      },
      template: '<div />'
    });
    wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    expect(merge).toHaveBeenCalledWith([{ customization_id: 'style', value: ['1', '2'] }]);
  });

  it('serializes computed query data without serializing the computed ref', () => {
    const TestComponent = defineComponent({
      setup () {
        useSelectedOptionValueUrlQuery(
          ref([{
            id: 'size',
            optionData: {
              showInUrlQuery: true,
              sku: 'size',
              values: [{ id: 'large', sku: 'large' }]
            }
          }] as any),
          ref([{ id: 'large', sku: 'large' }] as any),
          ref({ size: 'large' }),
          ref({ sku: 'forevers' } as any),
          jest.fn(),
          jest.fn(() => ({})),
          jest.fn()
        );

        return {};
      },
      template: '<div />'
    });

    expect(() => {
      wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    }).not.toThrow();
    expect(mockServices.router.replace).toHaveBeenCalledWith({
      query: {
        customization: 'size.large'
      },
      hash: undefined
    }, expect.any(Function));
  });

  it('follows selection changes, keeps unrelated data and skips redundant replacements', async () => {
    mockServices.route = {
      query: { customization: 'front_design.paw', size: '34', utm_source: 'example' },
      hash: '#details'
    };
    const selected = ref<Record<string, string | undefined>>({ front: 'paw' });
    const TestComponent = defineComponent({
      setup () {
        const values = [{ id: 'paw', sku: 'paw' }, { id: 'star', sku: 'star' }];
        useSelectedOptionValueUrlQuery(
          ref([{ id: 'front', optionData: { showInUrlQuery: true, sku: 'front_design', maxValuesCount: 1, values } }] as any),
          ref(values as any), selected as any, ref({ sku: 'product' } as any), jest.fn(), jest.fn(() => ({})), jest.fn()
        );
        return {};
      },
      template: '<div />'
    });
    wrapper = mountWithApplicationServices(TestComponent as any, mockServices);
    expect(mockServices.router.replace).not.toHaveBeenCalled();

    selected.value = { front: 'star' };
    await Vue.nextTick();
    expect(mockServices.router.replace).toHaveBeenLastCalledWith({
      query: { customization: 'front_design.star', size: '34', utm_source: 'example' }, hash: '#details'
    }, expect.any(Function));

    selected.value = {};
    await Vue.nextTick();
    expect(mockServices.router.replace).toHaveBeenLastCalledWith({
      query: { size: '34', utm_source: 'example' }, hash: '#details'
    }, expect.any(Function));
  });
});
