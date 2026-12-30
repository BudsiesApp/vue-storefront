import { AddressValidationStatusId } from '@vue-storefront/core/modules/shared/types/address-validation-status-id';

import BaseAddressDetails from '../types/BaseAddressDetails';

// The account and checkout can write one region differently: 0 or null without one, and with or without its name.
function getValidatedLocation (address: Partial<BaseAddressDetails>): string {
  return [
    address.country,
    address.region_id || address.state,
    address.city,
    address.streetAddress,
    address.apartmentNumber,
    address.zipCode
  ].join('|');
}

/**
 * A result made in checkout for the default address replaces the account's one only when it can be reused.
 */
export default function getDefaultAddressExtensionAttributes (
  defaultAddress: Partial<BaseAddressDetails>,
  checkoutAddress: BaseAddressDetails
): BaseAddressDetails['extension_attributes'] {
  const attributes = checkoutAddress.extension_attributes;
  const isUsable = attributes?.validation_status_id === AddressValidationStatusId.VALID ||
    !!attributes?.validation_customer_override;

  return isUsable && getValidatedLocation(defaultAddress) === getValidatedLocation(checkoutAddress)
    ? attributes
    : defaultAddress.extension_attributes;
}
