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

function createValidation (provider: { validate: jest.Mock }, options: { reuseLastResult?: boolean } = {}) {
  let validation: ReturnType<typeof useAddressValidation> | undefined;
  shallowMount({
    render: (h) => h('div'),
    setup () {
      validation = useAddressValidation({ interactiveVerdicts: ['CONFIRM', 'CONFIRM_ADD_SUBPREMISES'], ...options });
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

describe('reuseLastResult', () => {
  // The hash stands for the parts of the address that Google checks.
  const hashAddress = async (address: any) => [address.street.join(), address.postcode].join('|');

  beforeEach(() => {
    mockGenerateAddressHash.mockReset().mockImplementation(hashAddress);
  });

  function createProvider (verdict: string) {
    // Google returns the address it recognized along with the verdict.
    return { validate: jest.fn(async (address: any) => ({ verdict, suggested: { ...address } })) };
  }

  async function answerPrompt (check: Promise<boolean>, event: string, payload?: unknown): Promise<boolean> {
    await flushPromises();
    EventBus.$emit(event, payload);

    return check;
  }

  it.each([
    ['nothing changed', {}, 1],
    ['the name and phone changed', { firstName: 'Jane', phoneNumber: '2', vat_id: '3' }, 1],
    ['the street changed', { streetAddress: '2 Main St' }, 2]
  ])('validates a valid address again only when it changed: %s', async (_, change, validations) => {
    const provider = createProvider('ACCEPT');
    const { validateAddress } = createValidation(provider, { reuseLastResult: true });
    const address = createAddress();

    await validateAddress(address);
    address.value = { ...address.value, ...change };

    await expect(validateAddress(address)).resolves.toBe(true);
    expect(provider.validate).toHaveBeenCalledTimes(validations);
  });

  it('does not ask again after the shopper kept their version', async () => {
    const provider = createProvider('CONFIRM');
    const { validateAddress } = createValidation(provider, { reuseLastResult: true });
    const address = createAddress();

    await answerPrompt(validateAddress(address), ADDRESS_VALIDATION_EVENTS.ADDRESS_SELECTED, { type: 'entered' });
    await expect(validateAddress(address)).resolves.toBe(true);

    expect(provider.validate).toHaveBeenCalledTimes(1);
    expect(openModalCalls()).toHaveLength(1);
  });

  it('validates again after the shopper closed the prompt', async () => {
    const provider = createProvider('CONFIRM');
    const { validateAddress } = createValidation(provider, { reuseLastResult: true });
    const address = createAddress();

    await answerPrompt(validateAddress(address), ADDRESS_VALIDATION_EVENTS.MODAL_HIDE, ADDRESS_VALIDATION_MODAL_NAME);
    await answerPrompt(validateAddress(address), ADDRESS_VALIDATION_EVENTS.MODAL_HIDE, ADDRESS_VALIDATION_MODAL_NAME);

    expect(provider.validate).toHaveBeenCalledTimes(2);
  });

  it('validates again after a failed validation', async () => {
    const provider = { validate: jest.fn().mockRejectedValue(new Error('unavailable')) };
    const { validateAddress } = createValidation(provider, { reuseLastResult: true });
    const address = createAddress();

    await validateAddress(address);
    await validateAddress(address);

    expect(provider.validate).toHaveBeenCalledTimes(2);
  });

  it('uses a result stored with the address, and only when asked to', async () => {
    const stored = createAddress();
    stored.value.extension_attributes = {
      validation_status_id: AddressValidationStatusId.VALID,
      validation_hash: await hashAddress({ street: ['1 Main St', ''] })
    };
    const provider = createProvider('ACCEPT');

    await createValidation(provider, { reuseLastResult: true }).validateAddress(stored);
    expect(provider.validate).not.toHaveBeenCalled();

    await createValidation(provider).validateAddress(stored);
    expect(provider.validate).toHaveBeenCalledTimes(1);
  });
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
