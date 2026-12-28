import { onMounted, Ref } from 'vue';

import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';

import { Customization } from '../types/customization.interface';

// Must be called after `useCustomizationState`, which fills the state on mount
export function useExistingCartItemCleanup (
  existingCartItem: Ref<CartItem | undefined>,
  customizations: Ref<Customization[]>,
  removeAllUnavailableOptionValues: () => void
): void {
  onMounted(() => {
    // Without customizations the product is still loading, so nothing can be judged yet
    if (!existingCartItem.value || customizations.value.length === 0) {
      return;
    }

    removeAllUnavailableOptionValues();
  });
}
