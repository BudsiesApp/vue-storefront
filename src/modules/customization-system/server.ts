import { convertLegacyQueryList, restoreListCommas } from '@vue-storefront/core/helpers/query-list';
import { filtersQueryList } from '@vue-storefront/core/modules/catalog-next/helpers/category-query';
import { serverHooks } from '@vue-storefront/core/server/hooks';
import { customizationQueryList } from './helpers/customization-query';

// Vue Router matches paths case-insensitively
const categoryPathPattern = /^\/c\/[^/]+\/?$/i;

serverHooks.afterApplicationInitialized(({ app }) => {
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    const queryIndex = req.originalUrl.indexOf('?');
    const pathname = queryIndex < 0 ? req.originalUrl : req.originalUrl.slice(0, queryIndex);
    if (!/^\/(?![/\\])/.test(pathname)) return next();
    const params = new URLSearchParams(queryIndex < 0 ? '' : req.originalUrl.slice(queryIndex));
    const lists = categoryPathPattern.test(pathname) ? [customizationQueryList, filtersQueryList] : [customizationQueryList];
    const legacyLists = lists.filter(({ legacyNames }) => legacyNames.some((name) => params.has(name)));
    if (!legacyLists.length) return next();
    for (const list of legacyLists) convertLegacyQueryList(params, list);
    const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
    const query = restoreListCommas(params.toString());
    return res.redirect(301, `${path}${query ? `?${query}` : ''}`);
  });
});
