import Vue from 'vue';
import VueRouter, { NavigationGuardNext, Route } from 'vue-router';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

import { PageLoadingIndicatorModule } from '../../index';

jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, once: jest.fn() }));
jest.mock('src/modules/shared', () => ({ NAVIGATION_ABORTED: 'navigation-aborted' }));

Vue.use(VueRouter);

describe('PageLoadingIndicatorModule', () => {
  const setup = () => {
    const progress = { start: jest.fn(), increase: jest.fn(), finish: jest.fn() };
    const router = new VueRouter({ mode: 'abstract' });
    const pending: Record<string, { to: Route, next: NavigationGuardNext }> = {};

    PageLoadingIndicatorModule({ app: { $Progress: progress }, router } as any);
    router.beforeEach((to, from, next) => { pending[to.path] = { to, next }; });

    const navigate = (path: string) => {
      router.push(path).catch(() => {});
      return pending[path];
    };

    return { navigate, progress };
  };

  it('finishes when the navigation completes', () => {
    const { navigate, progress } = setup();
    const { next } = navigate('/first');

    expect(progress.start).toHaveBeenCalledTimes(1);
    expect(progress.finish).not.toHaveBeenCalled();

    next();

    expect(progress.finish).toHaveBeenCalledTimes(1);
  });

  it('finishes when the pending navigation is aborted', () => {
    const { navigate, progress } = setup();
    const { to, next } = navigate('/first');

    EventBus.$emit('navigation-aborted', to);
    next(false);

    expect(progress.finish).toHaveBeenCalledTimes(1);
  });

  it('ignores a late abort of a superseded navigation', () => {
    const { navigate, progress } = setup();
    const first = navigate('/first');
    const second = navigate('/second');

    EventBus.$emit('navigation-aborted', first.to);

    expect(progress.finish).not.toHaveBeenCalled();

    second.next();
    EventBus.$emit('navigation-aborted', first.to);

    expect(progress.finish).toHaveBeenCalledTimes(1);
  });
});
