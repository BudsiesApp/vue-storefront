import { processURLAddress } from '@vue-storefront/core/helpers';
import { TaskQueue } from '@vue-storefront/core/lib/sync';
import { currentStoreView } from '@vue-storefront/core/lib/multistore';
import TaskResponseError from '@vue-storefront/core/lib/sync/types/TaskResponseError';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { reportAddressApiFailure } from 'src/modules/shared';

import { actions } from '../../../store/actions';
import getters from '../../../store/getters';
import { mutations } from '../../../store/mutations';

jest.mock('config', () => ({
  budsies: {
    endpoint: 'https://api.example.com/api/ext/budsies'
  }
}));

jest.mock('@vue-storefront/i18n', () => ({
  __esModule: true,
  default: { t: (key: string) => key }
}));

jest.mock('src/modules/shared', () => ({
  ...jest.requireActual('src/modules/shared/helpers/get-api-error-message'),
  reportAddressApiFailure: jest.fn()
}));

jest.mock('@vue-storefront/core/helpers', () => ({
  processURLAddress: jest.fn((url: string) => url)
}));

jest.mock('@vue-storefront/core/lib/sync', () => ({
  TaskQueue: {
    execute: jest.fn()
  }
}));

jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: jest.fn()
}));

jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: {
    $emit: jest.fn(),
    $off: jest.fn(),
    $on: jest.fn(),
    $once: jest.fn()
  }
}));

describe('Budsies cart recovery actions', () => {
  beforeEach(() => {
    (processURLAddress as jest.Mock).mockClear();
    (TaskQueue.execute as jest.Mock).mockReset();
    (TaskQueue.execute as jest.Mock).mockResolvedValue({
      result: 'cart-token',
      resultCode: 200
    });
  });

  it('URL-encodes and forwards the optional promo-code instruction', async () => {
    await (actions as any).loadRecoverableCart({}, {
      recoveryId: 'recovery-id',
      recoveryCode: 'recovery-code',
      applyPromoCode: 'true&source=recovery link'
    });

    expect((TaskQueue.execute as jest.Mock).mock.calls[0][0].url).toBe(
      'https://api.example.com/api/ext/budsies/carts/recovery-requests?recoveryId=recovery-id&recoveryCode=recovery-code&token={{token}}&applyPromoCode=true%26source%3Drecovery%20link'
    );
  });

  it('preserves the existing request URL when the instruction is absent', async () => {
    await (actions as any).loadRecoverableCart({}, {
      recoveryId: 'recovery-id',
      recoveryCode: 'recovery-code'
    });

    expect((TaskQueue.execute as jest.Mock).mock.calls[0][0].url).toBe(
      'https://api.example.com/api/ext/budsies/carts/recovery-requests?recoveryId=recovery-id&recoveryCode=recovery-code&token={{token}}'
    );
  });
});

describe('shareBirthday', () => {
  const payload = { name: 'Rex', birthMonth: 2, birthDay: 29, email: 'order@example.com', orderId: 123 };

  beforeEach(() => (TaskQueue.execute as jest.Mock).mockReset());

  it('posts the birthday and order attributes and returns the result', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result: 'saved' });
    await expect((actions as any).shareBirthday({}, payload)).resolves.toBe('saved');
    const request = (TaskQueue.execute as jest.Mock).mock.calls[0][0];
    expect(request.url).toBe('https://api.example.com/api/ext/budsies/share/artists?token={{token}}');
    expect(request.payload.method).toBe('POST');
    expect(JSON.parse(request.payload.body)).toEqual(payload);
  });

  it('rejects a non-200 response', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 400, result: 'rejected' });
    await expect((actions as any).shareBirthday({}, payload)).rejects.toThrow('Error while sharing birthday rejected');
  });
});

describe('customer address failures', () => {
  const context = { rootGetters: { 'user/current': { id: 4 } } };

  beforeEach(() => {
    (TaskQueue.execute as jest.Mock).mockReset();
    (reportAddressApiFailure as jest.Mock).mockClear();
    (EventBus.$emit as jest.Mock).mockClear();
  });

  it('preserves the server message and reports a failed update without emitting success', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 503, result: { errorMessage: 'Service unavailable' } });

    await expect((actions as any).updateAddress(context, { address: { id: 9 } })).rejects.toThrow('Service unavailable');
    expect(reportAddressApiFailure).toHaveBeenCalledWith({ operation: 'customer-address-update', message: 'Service unavailable', status: 503, userId: 4, addressId: 9 });
    expect((TaskQueue.execute as jest.Mock).mock.calls[0][0].silent).toBe(true);
    expect(EventBus.$emit).not.toHaveBeenCalled();
  });

  it('uses the translated fallback for a no-response create failure', async () => {
    (TaskQueue.execute as jest.Mock).mockRejectedValue(new Error('network details'));

    await expect((actions as any).createNewAddress(context, { address: {} })).rejects.toThrow('Unable to add new address');
    expect(reportAddressApiFailure).toHaveBeenCalledWith({ operation: 'customer-address-create', message: 'Unable to add new address', status: undefined, userId: 4 });
    expect(EventBus.$emit).not.toHaveBeenCalled();
  });

  it('uses the fallback instead of a whitespace-only server message', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 500, result: { errorMessage: '  ' } });

    await expect((actions as any).updateAddress(context, { address: { id: 9 } })).rejects.toThrow(new Error('Unable to update address'));
    expect(reportAddressApiFailure).toHaveBeenCalledWith(expect.objectContaining({ message: 'Unable to update address', status: 500 }));
  });

  it('keeps the HTTP status of a non-JSON update response', async () => {
    (TaskQueue.execute as jest.Mock).mockRejectedValue(new TaskResponseError('Error with response - bad content-type!', 403));

    await expect((actions as any).updateAddress(context, { address: { id: 9 } })).rejects.toThrow(new Error('Unable to update address'));
    expect(reportAddressApiFailure).toHaveBeenCalledWith(expect.objectContaining({ status: 403 }));
  });
});

describe('createPlushieReminder', () => {
  const payload = { customerEmail: 'guest@example.com', remindDate: '2031-06-15' };

  beforeEach(() => {
    (TaskQueue.execute as jest.Mock).mockReset();
    (currentStoreView as jest.Mock).mockReturnValue({ storeId: 1 });
  });

  it('sends the selected date and resolves when scheduling is confirmed', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result: true });

    await expect((actions as any).createPlushieReminder({}, payload)).resolves.toBeUndefined();
    expect(TaskQueue.execute).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://api.example.com/api/ext/budsies/plushie-reminders',
      payload: expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload)
      })
    }));
  });

  it.each([false, 'true'])('rejects an unconfirmed Budsies result: %s', async (result) => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result });
    await expect((actions as any).createPlushieReminder({}, payload)).rejects.toThrow();
  });

  it('rejects an error code', async () => {
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 500, result: true });
    await expect((actions as any).createPlushieReminder({}, payload)).rejects.toThrow();
  });

  it('propagates a request failure', async () => {
    const error = new Error('network failure');
    (TaskQueue.execute as jest.Mock).mockRejectedValue(error);
    await expect((actions as any).createPlushieReminder({}, payload)).rejects.toBe(error);
  });

  it('preserves code-only confirmation for another store', async () => {
    (currentStoreView as jest.Mock).mockReturnValue({ storeId: 2 });
    (TaskQueue.execute as jest.Mock).mockResolvedValue({ resultCode: 200, result: false });
    await expect((actions as any).createPlushieReminder({}, payload)).resolves.toBeUndefined();
  });
});

describe('rush options', () => {
  it('shares a failed request with its callers and lets a later caller load the options', async () => {
    const state: any = { productRushAddons: {}, isRushAddonsLoaded: false, rushAddonsLoadingPromise: undefined };
    const context = {
      state,
      commit: (type: string, payload: unknown) => (mutations as any)[type](state, payload),
      getters: { get extraPhotoAddonsLoadingPromise () { return (getters as any).extraPhotoAddonsLoadingPromise(state); } }
    };
    const load = () => (actions as any).loadProductsRushAddons(context, { productSku: 'forevers' });
    (TaskQueue.execute as jest.Mock).mockReset().mockRejectedValueOnce(new Error('rush failed'));

    const results = await Promise.allSettled([load(), load()]);

    expect(results.map(({ status }) => status)).toEqual(['rejected', 'rejected']);
    expect(TaskQueue.execute).toHaveBeenCalledTimes(1);
    expect(state.isRushAddonsLoaded).toBe(false);

    (TaskQueue.execute as jest.Mock).mockResolvedValue({ result: {} });
    await Promise.all([load(), load()]);
    await load();

    expect(TaskQueue.execute).toHaveBeenCalledTimes(2);
    expect(state.isRushAddonsLoaded).toBe(true);
  });
});
