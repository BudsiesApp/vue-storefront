import { ref } from 'vue';
import { shallowMount } from '@vue/test-utils';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { AddressValidationStatusId } from '@vue-storefront/core/modules/shared/types/address-validation-status-id';

import { useAddressValidation } from '../../../composables/use-address-validation';
import { ADDRESS_VALIDATION_EVENTS } from '../../../types/address-validation-events';

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ dispatch: () => {} })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/modules/shared', () => ({
  AddressValidationStatusId: jest.requireActual('@vue-storefront/core/modules/shared/types/address-validation-status-id').AddressValidationStatusId,
  generateAddressHash: async () => 'hash'
}));
jest.mock('../../../helpers/check-country-supported', () => ({ checkCountrySupported: () => true }));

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

it('keeps the unit, marks the address unverified and resolves the original check when the recheck of an edited address returns an ERROR result', async () => {
  const provider = {
    validate: jest.fn()
      .mockResolvedValueOnce({ verdict: 'CONFIRM_ADD_SUBPREMISES' })
      .mockResolvedValueOnce({ verdict: 'ERROR', message: 'service error' })
  };
  const { validateAddress } = createValidation(provider);
  const address = ref<any>({ country: 'US', streetAddress: '1 Main St', apartmentNumber: '' });

  const check = validateAddress(address);
  await new Promise(resolve => setTimeout(resolve));

  EventBus.$emit(ADDRESS_VALIDATION_EVENTS.ADDRESS_SELECTED, { type: 'modified', address: { apartmentNumber: '5' } });

  await expect(check).resolves.toBe(true);
  expect(provider.validate).toHaveBeenCalledTimes(2);
  expect(address.value.apartmentNumber).toBe('5');
  expect(address.value.extension_attributes.validation_status_id).toBe(AddressValidationStatusId.UNVERIFIED);
});
