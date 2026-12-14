import { trailingSlashRedirect } from '../../trailing-slash-redirect';

it('preserves the original repeated and encoded query pairs', () => {
  expect(trailingSlashRedirect('/create', '/create?customization=a.b&customization=c.d&utm_source=a%2Bb'))
    .toBe('/create/?customization=a.b&customization=c.d&utm_source=a%2Bb');
});
