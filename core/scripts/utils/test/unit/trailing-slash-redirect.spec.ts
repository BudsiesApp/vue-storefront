import { trailingSlashRedirect } from '../../trailing-slash-redirect';

it.each([
  ['/create', ''],
  ['/create?filters=color.12%2Csize.34&ref=a%2Cb&ref=c%2Bd', '?filters=color.12,size.34&ref=a%2Cb&ref=c%2Bd'],
  ['/create?customization=a.b%2cc.d&utm_source=a%2Bb', '?customization=a.b,c.d&utm_source=a%2Bb'],
  ['/create?%66ilters=color.12%2Csize.34&%72ef=a%2Cb', '?%66ilters=color.12,size.34&%72ef=a%2Cb'],
  ['/create??customization=a%2Cb', '??customization=a%2Cb']
])('adds a slash to %s and restores only list commas', (originalUrl, query) => {
  expect(trailingSlashRedirect('/create', originalUrl)).toBe(`/create/${query}`);
});
