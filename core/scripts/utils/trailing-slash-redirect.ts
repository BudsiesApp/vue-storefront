export function trailingSlashRedirect (path: string, originalUrl: string): string {
  const queryIndex = originalUrl.indexOf('?');
  return `${path}/${queryIndex < 0 ? '' : originalUrl.slice(queryIndex)}`;
}
