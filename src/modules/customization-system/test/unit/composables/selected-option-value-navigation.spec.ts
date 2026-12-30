import { mount, Wrapper } from '@vue/test-utils';
import Vue, { defineComponent, ref } from 'vue';
import VueRouter from 'vue-router';

import {
  createRouteView,
  routeInjectionKey,
  routerInjectionKey
} from '@vue-storefront/core/application-services';

import { useAvailableCustomizations } from '../../../composables/use-available-customizations';
import { useCustomizationState } from '../../../composables/use-customization-state';
import { useCustomizationsOptionsDefaultValue } from '../../../composables/use-customizations-options-default-value';
import { useSelectedOptionValueUrlQuery } from '../../../composables/use-selected-option-value-url-query';

Vue.use(VueRouter);

const MOMMY = 'phrasePetsiesILoveMommy';
const DADDY = 'phrasePetsiesILoveDaddy';
const OWN = 'phrasePetsiesOwnDesign';
const HEART = 'phrasePetsiesBackHeart';
const PAWS = 'phrasePetsiesBackPaws';
const address = (...pairs: string[]) => `/pillow/?customization=${pairs.join(',')}`;

function createOption (id: string, sku: string, valueSkus: string[], defaultSku?: string) {
  return {
    id,
    sn: 1,
    type: 'option',
    isEnabled: true,
    optionData: {
      sku,
      showInUrlQuery: true,
      displayWidget: 'thumbnails_list',
      maxValuesCount: 1,
      values: valueSkus.map(value => ({ id: value, sku: value, isEnabled: true, isDefault: value === defaultSku }))
    }
  };
}

function createCustomizations (defaultBack?: string) {
  const availabilityRules = { forActivatedOptionValueIds: [MOMMY, DADDY] };
  return [
    createOption('front', 'front_design', [MOMMY, DADDY, OWN], MOMMY),
    createOption('back', 'back_design', [HEART, PAWS], defaultBack),
    { id: 'photo', sn: 2, type: 'option', isEnabled: true, optionData: { displayWidget: 'image_upload' } },
    { id: 'name', sn: 3, type: 'option', isEnabled: true, availabilityRules, optionData: { displayWidget: 'text_input' } },
    {
      id: 'accent',
      sn: 4,
      type: 'option',
      isEnabled: true,
      availabilityRules,
      optionData: { displayWidget: 'colors_list', maxValuesCount: 1, values: [{ id: 'pink', sku: 'pink', isEnabled: true }] }
    }
  ];
}

describe('design options on navigation within an open form', () => {
  let wrapper: Wrapper<Vue> | undefined;

  beforeEach(() => {
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    wrapper?.destroy();
    wrapper = undefined;
    jest.restoreAllMocks();
  });

  async function settle () {
    for (let i = 0; i < 10; i++) await Vue.nextTick();
  }

  async function openForm (location: string, defaultBack?: string) {
    let form: ReturnType<typeof useCustomizationState>;
    const Form = defineComponent({
      setup () {
        const customizations = ref(createCustomizations(defaultBack)) as any;
        form = useCustomizationState();
        const available = useAvailableCustomizations(
          customizations, form.selectedOptionValuesIds, form.customizationOptionValue, form.updateCustomizationOptionValue
        );
        useCustomizationsOptionsDefaultValue(
          available.availableCustomizations,
          available.customizationAvailableOptionValues,
          form.customizationOptionValue,
          form.updateCustomizationOptionValue
        );
        useSelectedOptionValueUrlQuery(
          customizations,
          available.availableOptionValues,
          form.customizationOptionValue,
          ref({ sku: 'pillow' } as any),
          form.mergeCustomizationState,
          available.removeUnavailableOptionValues,
          form.updateCustomizationOptionValue
        );
        return {};
      },
      render: h => h('div')
    });
    const router = new VueRouter({
      mode: 'abstract',
      routes: [
        { path: '/pillow/', component: Form as any },
        { path: '/rewrite/', beforeEnter: (_to, _from, next) => next(address(`front_design.${DADDY}`, `back_design.${HEART}`)) }
      ]
    });
    await router.push(location);
    wrapper = mount({ render: h => h('router-view') } as any, {
      router,
      provide: {
        [routerInjectionKey as symbol]: router,
        [routeInjectionKey as symbol]: createRouteView(router)
      }
    });
    await settle();

    const update = async (customizationId: string, value: any) => {
      form.updateCustomizationOptionValue({ customizationId, value });
      await settle();
    };
    await update('photo', { url: 'photo.jpg' });
    await update('name', 'Rex');
    await update('accent', 'pink');

    return {
      state: () => form.customizationOptionValue.value,
      url: () => router.currentRoute.fullPath,
      historyLength: () => (router as any).history.stack.length,
      update,
      visit: async (to: string) => {
        await router.push(to).catch(error => {
          if (!VueRouter.isNavigationFailure(error)) throw error;
        });
        await settle();
      },
      go: async (delta: number) => {
        router.go(delta);
        await settle();
      }
    };
  }

  const entries = { photo: { url: 'photo.jpg' }, name: 'Rex', accent: 'pink' };

  it('follows a rewrite, Back and Forward without keeping a design the address omits', async () => {
    const first = address(`front_design.${MOMMY}`);
    const second = address(`front_design.${DADDY}`, `back_design.${HEART}`);
    const { state, url, visit, go, historyLength } = await openForm(first);

    await visit('/rewrite/');
    expect(state()).toEqual({ front: DADDY, back: HEART, ...entries });
    expect(url()).toBe(second);

    await go(-1);
    expect(state()).toEqual({ front: MOMMY, ...entries });
    expect(url()).toBe(first);

    await go(1);
    expect(state()).toEqual({ front: DADDY, back: HEART, ...entries });
    expect(url()).toBe(second);
    expect(historyLength()).toBe(2);
  });

  it.each([
    ['an omitted option', address(`front_design.${DADDY}`), DADDY],
    ['an unavailable value', address(`front_design.${DADDY}`, 'back_design.missing'), DADDY],
    ['an address without a design', '/pillow/', MOMMY]
  ])('returns to the default for %s', async (_name, to, front) => {
    const { state, url, visit } = await openForm(address(`front_design.${DADDY}`, `back_design.${HEART}`), PAWS);

    await visit(to);
    expect(state()).toEqual({ front, back: PAWS, ...entries });
    expect(url()).toBe(address(`front_design.${front}`, `back_design.${PAWS}`));
  });

  it.each([
    ['old', `/pillow/?front_design=${DADDY}&back_design=${HEART}&utm_source=example#details`],
    ['lowercase', `${address(`front_design.${DADDY}`, `back_design.${HEART}`).toLowerCase()}&utm_source=example#details`]
  ])('writes catalog SKUs after %s links that keep the selections', async (_name, to) => {
    const { state, url, visit, historyLength } = await openForm(address(`front_design.${DADDY}`, `back_design.${HEART}`));
    const scrollTo = (window.scrollTo as jest.Mock).mockClear();

    await visit(to);
    expect(state()).toEqual({ front: DADDY, back: HEART, ...entries });
    const { searchParams, hash } = new URL(url(), 'https://example.com');
    expect(Object.fromEntries(searchParams)).toEqual({
      customization: `front_design.${DADDY},back_design.${HEART}`,
      utm_source: 'example'
    });
    expect(hash).toBe('#details');
    expect(historyLength()).toBe(2);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('keeps edits and cleared options, also when the open address is followed again', async () => {
    const { state, url, visit, update, historyLength } = await openForm(address(`front_design.${DADDY}`, `back_design.${HEART}`));

    await update('front', MOMMY);
    await update('back', undefined);
    expect(state()).toEqual({ front: MOMMY, ...entries });
    expect(url()).toBe(address(`front_design.${MOMMY}`));

    await visit(url());
    expect(state()).toEqual({ front: MOMMY, ...entries });
    expect(historyLength()).toBe(1);
  });

  it('removes only the entries that the new design does not offer', async () => {
    const { state, visit } = await openForm(address(`front_design.${MOMMY}`));

    await visit(address(`front_design.${DADDY}`));
    expect(state()).toEqual({ front: DADDY, ...entries });

    await visit(address(`front_design.${OWN}`));
    expect(state()).toEqual({ front: OWN, photo: entries.photo });
  });
});
