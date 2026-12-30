import { getMultiStoreLocalStorageKey } from './get-multi-store-local-storage-key.function';

export function checkMultiStoreLocalStorageKey (key: string, path: string): boolean {
  return key === getMultiStoreLocalStorageKey(path);
}
