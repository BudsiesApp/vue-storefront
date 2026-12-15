import { coreHooks } from '@vue-storefront/core/hooks';

let isAppMounted = false;
let pendingChange: (() => void) | undefined;

export function registerAppMountListener (): void {
  coreHooks.afterAppMounted(() => {
    isAppMounted = true;

    const change = pendingChange;
    pendingChange = undefined;

    if (change) {
      change();
    }
  });
}

/**
 * Runs the change immediately after the app is mounted. Before that only the latest change is kept.
 */
export function applyAfterAppMount (change: () => void): void {
  if (isAppMounted) {
    change();
    return;
  }

  pendingChange = change;
}

export function resetAppMountState (): void {
  isAppMounted = false;
  pendingChange = undefined;
}
