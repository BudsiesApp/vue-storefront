import Vue from 'vue';
import Vuex, { Store } from 'vuex';

import { checkoutModule } from '@vue-storefront/core/modules/checkout/store/checkout';
import * as types from '@vue-storefront/core/modules/checkout/store/checkout/mutation-types';
import Checkout from '@vue-storefront/core/pages/Checkout';

jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (s: string) => s } }));
jest.mock('config', () => ({
  shipping: { methods: [] },
  orders: { payment_methods_mapping: { card: 'braintree' } }
}));
jest.mock('vue-offline/mixin', () => ({}));
jest.mock('@vue-storefront/core/mixins/composite', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: () => ({ tax: {} }), localizedRoute: (s: string) => s }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('@vue-storefront/core/request-services', () => ({ setServerRedirect: jest.fn() }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {}, debug: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({ CHECKOUT_UPDATE_SUCCESS_ORDER_DATA_MUTATION: 'checkout/success' }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/core/modules/checkout/helpers/require-payment-totals', () => ({
  requirePaymentTotals: () => ({ base_grand_total: 10 })
}));

Vue.use(Vuex);

const personalDetails = { firstName: 'Jane', lastName: 'Doe', emailAddress: 'jane@example.com' };
const shippingDetails = {
  country: 'US',
  city: 'New York',
  zipCode: '30576',
  streetAddress: '1 Main St',
  apartmentNumber: '',
  shippingMethod: 'flatrate',
  shippingCarrier: 'flatrate'
};
const paymentDetails = { country: 'US', city: 'Albany', streetAddress: '2 Side St', paymentMethod: 'card' };

// Checkout skips its opening when it already has a placed order.
function createPage () {
  const store = new Store<any>({
    state: { user: { current: null } },
    modules: {
      checkout: {
        ...checkoutModule,
        state: JSON.parse(JSON.stringify(checkoutModule.state)),
        getters: { ...checkoutModule.getters, getSuccessOrderData: () => ({}), getShippingDetails: s => s.shippingDetails }
      },
      budsies: {
        namespaced: true,
        actions: { updatePersonalDetails: () => {} }
      },
      cart: {
        namespaced: true,
        state: { cartItems: [], cartServerToken: 'quote' },
        getters: { isVirtualCart: () => false }
      }
    }
  });
  const page = new Vue({
    extends: Checkout,
    store,
    computed: { isSuccess: () => false },
    beforeCreate () {
      const $route = { hash: '' };
      const navigate = ({ hash }: { hash: string }) => { $route.hash = hash; };
      // Going back changes the URL later, so the tests name the entry that it reaches.
      Object.assign(this, { $route, $router: { push: jest.fn(navigate), replace: jest.fn(navigate), go: jest.fn() } });
    },
    render: h => h('div')
  }).$mount() as any;

  // The buttons of the steps, up to Review.
  const submit = () => {
    page.onAfterPersonalDetails({ ...personalDetails });
    page.onAfterShippingDetails({ ...shippingDetails });
    page.onAfterPaymentDetails({ ...paymentDetails });
  };
  // The URL after browser Back or Forward, or after going back from a button.
  const reach = (hash: string) => {
    page.$route.hash = hash && `#${hash}`;
    page.activateHashSection();
  };
  const openSection = () => Object.keys(page.activeSection).find(section => page.activeSection[section]);
  const hashes = (navigation: 'push' | 'replace') =>
    page.$router[navigation].mock.calls.map(([location]: any) => location.hash);

  return { page, store, submit, reach, openSection, hashes };
}

describe('Checkout', () => {
  describe('order', () => {
    it('has the payment method that a refresh replaced', () => {
      const { page, store, submit } = createPage();
      submit();

      store.commit(`checkout/${types.CHECKOUT_UPDATE_PAYMENT_DETAILS}`, { paymentMethod: 'paypal' });

      expect(page.prepareOrder().addressInformation.payment_method_code).toBe('paypal');
    });
  });

  it('keeps the submitted billing address when the form of Review differs from it', () => {
    const { page, store, submit } = createPage();
    submit();

    // Review's form is a copy of the shipping address when the two differ only by the apartment.
    page.onPaymentMethodChanged({ ...shippingDetails, apartmentNumber: '5', paymentMethod: 'paypal' });

    expect(store.state.checkout.paymentDetails).toMatchObject({
      city: 'Albany',
      paymentMethod: 'paypal'
    });
    expect(page.prepareOrder().addressInformation).toMatchObject({
      billingAddress: { city: 'Albany' },
      payment_method_code: 'paypal'
    });
  });

  it('tells refreshes whether the Billing step is still ahead', () => {
    const { page, store } = createPage();
    const isAhead = () => store.getters['checkout/isBillingStepAhead'];

    expect(['personalDetails', 'shipping', 'payment', 'orderReview'].map(section => {
      page.activateSection(section);
      return isAhead();
    })).toEqual([true, true, false, false]);

    page.activateSection('shipping', { replaceHistoryEntry: true });
    page.$destroy();
    expect(isAhead()).toBe(false);
  });

  describe('steps and browser history', () => {
    function createReviewedPage () {
      const context = createPage();
      context.submit();
      context.page.$router.push.mockClear();
      context.page.$router.replace.mockClear();

      return context;
    }

    it('adds a history entry for a later step', () => {
      const { page, submit, openSection, hashes } = createPage();
      page.$router.push.mockClear();

      submit();

      expect(openSection()).toBe('orderReview');
      expect(hashes('push')).toEqual(['#shipping', '#payment', '#orderReview']);
    });

    it.each([
      ['', ['payment']],
      [' past an entry outside the steps', ['main-content', 'payment']]
    ])('goes back to an earlier step one entry at a time%s', (_, entriesBetween) => {
      const { page, reach, openSection, hashes } = createReviewedPage();

      page.activateSection('shipping');
      entriesBetween.forEach(entry => {
        reach(entry);
        expect(openSection()).toBe('orderReview');
      });
      expect(page.$router.go.mock.calls).toEqual(Array(entriesBetween.length + 1).fill([-1]));

      reach('shipping');

      expect(openSection()).toBe('shipping');
      expect(page.$router.go).toHaveBeenCalledTimes(entriesBetween.length + 1);
      expect([...hashes('push'), ...hashes('replace')]).toEqual([]);
    });

    it('ignores a second press of Edit within 500 ms', () => {
      jest.useFakeTimers();
      const { page } = createReviewedPage();
      const pressEdit = () => page.onBeforeEdit('shipping');

      pressEdit();
      pressEdit();
      jest.advanceTimersByTime(500);
      expect(page.$router.go).toHaveBeenCalledTimes(1);

      pressEdit();
      expect(page.$router.go).toHaveBeenCalledTimes(2);
      jest.useRealTimers();
    });

    it('goes back from a URL that names a later step and leaves the open step', () => {
      const { page, reach, openSection } = createReviewedPage();
      reach('shipping');

      reach('payment');

      expect(openSection()).toBe('shipping');
      expect(page.$router.go.mock.calls).toEqual([[-1]]);
    });

    it('opens the step of a URL that names an earlier one', () => {
      const { page, reach, openSection, hashes } = createReviewedPage();

      reach('payment');

      expect(openSection()).toBe('payment');
      expect(page.$router.go).not.toHaveBeenCalled();
      expect([...hashes('push'), ...hashes('replace')]).toEqual([]);
    });

    it('replaces a URL without a hash with Contact', () => {
      const { page, reach, openSection, hashes } = createReviewedPage();

      reach('');

      expect(openSection()).toBe('personalDetails');
      expect(hashes('replace')).toEqual(['#personalDetails']);
      expect(page.$router.push).not.toHaveBeenCalled();
    });
  });
});
