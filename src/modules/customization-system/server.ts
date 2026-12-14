import { serverHooks } from '@vue-storefront/core/server/hooks';
import { convertLegacyCustomizationQuery } from './helpers/customization-query';
import { legacyCustomizationQueryNames } from './helpers/legacy-customization-query-names';

serverHooks.afterApplicationInitialized(({ app }) => {
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    const queryIndex = req.originalUrl.indexOf('?');
    const pathname = queryIndex < 0 ? req.originalUrl : req.originalUrl.slice(0, queryIndex);
    if (!/^\/(?![/\\])/.test(pathname)) return next();
    const params = new URLSearchParams(queryIndex < 0 ? '' : req.originalUrl.slice(queryIndex));
    if (!legacyCustomizationQueryNames.some((name) => params.has(name))) return next();
    const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
    const query = convertLegacyCustomizationQuery(params).toString();
    return res.redirect(301, `${path}${query ? `?${query}` : ''}`);
  });
});
