import { isServer } from '@vue-storefront/core/helpers';
import { onBeforeUnmount, onMounted, Ref, watch } from 'vue';

/**
 * Starts once in the browser, when the document has loaded and the source satisfies `ready`, in either order.
 * `start` may return a function that cancels its pending work when the component unmounts.
 */
export function useAfterPageLoad<T> (source: Ref<T>, ready: (value: T) => boolean, start: (value: T) => (() => void) | void) {
  let loaded = false;
  let started = false;
  let stopWatching = () => {};
  let cancel: (() => void) | void;
  const tryStart = () => {
    if (started || !loaded || !ready(source.value)) return;
    started = true;
    stopWatching();
    cancel = start(source.value);
  };
  const onLoad = () => {
    loaded = true;
    tryStart();
  };

  onMounted(() => {
    if (isServer) return;
    stopWatching = watch(source, tryStart);
    if (document.readyState === 'complete') {
      onLoad();
      return;
    }
    window.addEventListener('load', onLoad, { once: true });
  });
  onBeforeUnmount(() => {
    window.removeEventListener('load', onLoad);
    stopWatching();
    if (cancel) cancel();
  });
}
