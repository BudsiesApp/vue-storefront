import { ref } from 'vue';
import { shallowMount } from '@vue/test-utils';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { AddressValidationStatusId } from '@vue-storefront/core/modules/shared/types/address-validation-status-id';

import { useAddressValidation } from '../../../composables/use-address-validation';
import { ADDRESS_VALIDATION_EVENTS } from '../../../types/address-validation-events';
import { ADDRESS_VALIDATION_MODAL_NAME } from '../../../types/modal-names';

const mockDispatch = jest.fn();
const mockGenerateAddressHash = jest.fn();
jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ dispatch: (...args) => mockDispatch(...args) })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/modules/shared', () => ({
  AddressValidationStatusId: jest.requireActual('@vue-storefront/core/modules/shared/types/address-validation-status-id').AddressValidationStatusId,
  generateAddressHash: (...args) => mockGenerateAddressHash(...args)
}));
jest.mock('../../../helpers/check-country-supported', () => ({ checkCountrySupported: () => true }));

beforeEach(() => {
  mockDispatch.mockReset();
  mockGenerateAddressHash.mockReset().mockResolvedValue('hash');
});

function createValidation (provider: { validate: jest.Mock }) {
  let validation: ReturnType<typeof useAddressValidation> | undefined;
  shallowMount({
    render: (h) => h('div'),
    setup () {
      validation = useAddressValidation({ interactiveVerdicts: ['CONFIRM', 'CONFIRM_ADD_SUBPREMISES'] });
      return {};
    }
  }, { provide: { AddressValidationProviderService: provider } });

  if (!validation) throw new Error('Composable was not set up');

  return validation;
}

function createAddress () {
  return ref<any>({ country: 'US', streetAddress: '1 Main St', apartmentNumber: '' });
}

function createDeferred<T> () {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>(_resolve => { resolve = _resolve; });

  return { promise, resolve };
}

const flushPromises = () => new Promise(resolve => setTimeout(resolve));

const openModalCalls = () => mockDispatch.mock.calls.filter(([action]) => action === 'ui/openModal');

it('keeps the unit, marks the address unverified and resolves the original check when processing the recheck result of an edited address fails', async () => {
  const provider = {
    validate: jest.fn()
      .mockResolvedValueOnce({ verdict: 'CONFIRM_ADD_SUBPREMISES' })
      .mockResolvedValueOnce({ verdict: 'ACCEPT' })
  };
  mockGenerateAddressHash.mockRejectedValueOnce(new Error('hashing failed'));
  const { validateAddress } = createValidation(provider);
  const address = createAddress();

  const check = validateAddress(address);
  await flushPromises();

  EventBus.$emit(ADDRESS_VALIDATION_EVENTS.ADDRESS_SELECTED, { type: 'modified', address: { apartmentNumber: '5' } });

  await expect(check).resolves.toBe(true);
  expect(provider.validate).toHaveBeenCalledTimes(2);
  expect(address.value.apartmentNumber).toBe('5');
  expect(address.value.extension_attributes.validation_status_id).toBe(AddressValidationStatusId.UNVERIFIED);
});

describe('cancelValidation', () => {
  it('closes the open prompt, resolves the check as false and ignores later answers', async () => {
    const provider = { validate: jest.fn().mockResolvedValue({ verdict: 'CONFIRM' }) };
    const { validateAddress, cancelValidation } = createValidation(provider);
    const address = createAddress();

    const check = validateAddress(address);
    await flushPromises();
    expect(openModalCalls()).toHaveLength(1);

    cancelValidation();

    await expect(check).resolves.toBe(false);
    expect(mockDispatch).toHaveBeenLastCalledWith('ui/closeModal', { name: ADDRESS_VALIDATION_MODAL_NAME });

    const addressAfterCancellation = address.value;
    EventBus.$emit(ADDRESS_VALIDATION_EVENTS.ADDRESS_SELECTED, { type: 'suggested', address: { streetAddress: '2 Other St' } });
    await flushPromises();
    expect(address.value).toBe(addressAfterCancellation);
  });

  it('opens no prompt for a late provider response and starts no further check', async () => {
    const response = createDeferred<any>();
    const provider = { validate: jest.fn().mockReturnValue(response.promise) };
    const { validateAddress, cancelValidation } = createValidation(provider);

    const check = validateAddress(createAddress());
    cancelValidation();
    response.resolve({ verdict: 'CONFIRM' });

    await expect(check).resolves.toBe(false);
    await expect(validateAddress(createAddress())).resolves.toBe(false);
    expect(provider.validate).toHaveBeenCalledTimes(1);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('opens no prompt for a late response to the recheck of an edited address', async () => {
    const response = createDeferred<any>();
    const provider = {
      validate: jest.fn()
        .mockResolvedValueOnce({ verdict: 'CONFIRM_ADD_SUBPREMISES' })
        .mockReturnValueOnce(response.promise)
    };
    const { validateAddress, cancelValidation } = createValidation(provider);

    const check = validateAddress(createAddress());
    await flushPromises();
    EventBus.$emit(ADDRESS_VALIDATION_EVENTS.ADDRESS_SELECTED, { type: 'modified', address: { apartmentNumber: '5' } });
    await flushPromises();
    expect(provider.validate).toHaveBeenCalledTimes(2);

    cancelValidation();
    response.resolve({ verdict: 'CONFIRM_ADD_SUBPREMISES' });

    await expect(check).resolves.toBe(false);
    expect(openModalCalls()).toHaveLength(1);
  });
});
