import { restoreListCommas } from '../../helpers/query-list';

export function trailingSlashRedirect (path: string, originalUrl: string): string {
  const queryIndex = originalUrl.indexOf('?');
  return `${path}/${queryIndex < 0 ? '' : `?${restoreListCommas(originalUrl.slice(queryIndex + 1))}`}`;
}
