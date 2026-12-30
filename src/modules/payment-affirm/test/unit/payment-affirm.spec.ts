import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

import { PaymentAffirm } from '../..';
import { getCheckoutObject } from '../../helpers/get-checkout-object.service';
import { AFFIRM_METHOD_CODE } from '../../types/AffirmPaymentMethod';

jest.mock('@vue-storefront/core/hooks', () => ({ coreHooks: { afterAppInit: (hook: () => void) => hook() } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn(), $on: jest.fn() }
}));
jest.mock('../../assets/affirm-icon.svg', () => '', { virtual: true });
jest.mock('../../components/storyblok', () => jest.fn());
jest.mock('../../../shared', () => ({ PAYMENT_ERROR_EVENT: 'payment-error' }));
jest.mock('../../helpers/add-affirm-script.function', () => jest.fn());
jest.mock('../../helpers/get-checkout-object.service', () => ({ getCheckoutObject: jest.fn() }));

const billing = { address: { city: 'Tiger' } };

async function openCheckout (isVirtualCart: boolean, checkoutObject: Record<string, unknown>) {
  const checkout: any = Object.assign(jest.fn(), { open: jest.fn() });
  (window as any).affirm = { ui: { ready: jest.fn() }, checkout };
  jest.mocked(getCheckoutObject).mockResolvedValue(checkoutObject);
  jest.mocked(EventBus.$on).mockClear();
  PaymentAffirm({
    app: { $isServer: false },
    store: { getters: { 'cart/isVirtualCart': isVirtualCart } },
    appConfig: {}
  } as any);
  const handler = (event: string) => jest.mocked(EventBus.$on).mock.calls.filter(([name]) => name === event)[0][1] as any;

  handler('checkout-payment-method-changed')(AFFIRM_METHOD_CODE);
  await handler('checkout-before-placeOrder')();

  return checkout.mock.calls[0][0];
}

describe('PaymentAffirm', () => {
  it('sends the billing address as the shipping address of a cart without physical items', async () => {
    await expect(openCheckout(true, { billing })).resolves.toEqual({ billing, shipping: billing });
  });

  it('leaves a cart with physical items as it is', async () => {
    await expect(openCheckout(false, { billing })).resolves.toEqual({ billing });
  });
});
