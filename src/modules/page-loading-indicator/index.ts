import Vue from 'vue';
import VueProgressBar from 'vue-progressbar';
import { Route } from 'vue-router';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { StorefrontModule } from '@vue-storefront/core/lib/modules';
import { isServer, once } from '@vue-storefront/core/helpers';
import { NAVIGATION_ABORTED } from 'src/modules/shared';

import { VueProgressBarOptions } from './vue-progress-bar.options';

export const PageLoadingIndicatorModule: StorefrontModule = function ({ app, router }) {
  once('__VUE_USE_PROGRESSBAR__', () => {
    Vue.use(VueProgressBar, VueProgressBarOptions);
  })

  if (isServer) {
    return;
  }

  let pendingRoute: Route | undefined;

  const finish = () => {
    pendingRoute = undefined;
    app.$Progress.finish();
  };

  router.beforeEach((to, from, next) => {
    pendingRoute = to;
    app.$Progress.start();
    app.$Progress.increase(40);
    next();
  });

  router.afterEach(finish);

  // Vue Router does not run afterEach hooks for an aborted navigation.
  EventBus.$on(NAVIGATION_ABORTED, (to: Route) => {
    if (to === pendingRoute) {
      finish();
    }
  });
}
