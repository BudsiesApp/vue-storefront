import { coreHooks } from '@vue-storefront/core/hooks';

let isAppMounted = false;
let isApplyingPendingChange = false;
let pendingChange: (() => void) | undefined;

export function registerAppMountListener (): void {
  coreHooks.afterAppMounted(() => {
    isAppMounted = true;

    const change = pendingChange;
    pendingChange = undefined;

    if (!change) {
      return;
    }

    isApplyingPendingChange = true;

    try {
      change();
    } finally {
      isApplyingPendingChange = false;
    }
  });
}

/**
 * The pending change comes from content already saved in storage, so applying it must not write it back.
 */
export function isPendingChangeApplying (): boolean {
  return isApplyingPendingChange;
}

/**
 * Runs the change immediately after the app is mounted. Before that only the latest change is kept,
 * and `persistNow` stores its content right away, so storage always holds the latest campaign.
 */
export function applyAfterAppMount (change: () => void, persistNow?: () => void): void {
  if (isAppMounted) {
    change();
    return;
  }

  if (persistNow) {
    persistNow();
  }

  pendingChange = change;
}

export function resetAppMountState (): void {
  isAppMounted = false;
  isApplyingPendingChange = false;
  pendingChange = undefined;
}
