import { ConstructorPlush, coverageCountryPhrases } from './constructor-shipping';

type Translate = (key: string, values?: Record<string, string>) => string;

export function constructorCoverage (
  quantity: number,
  plush: ConstructorPlush,
  upgrades: string[],
  countryCode: string,
  countryName: string,
  t: Translate
): string {
  const words = ['one', 'two', 'three', 'four', 'five'];
  const name = plush === 'budsie'
    ? (quantity === 1 ? 'Budsie' : 'Budsies')
    : (quantity === 1 ? 'Selfie' : 'Selfies');
  const country = t(coverageCountryPhrases[countryCode] || countryName);
  const base = t('Covers {quantity} {plush}', { quantity: t(words[quantity - 1]), plush: t(name) });
  const withUpgrades = upgrades.length
    ? t(quantity === 1 ? ', with {upgrades}' : ', each with {upgrades}', { upgrades: upgrades.join(t(' and ')) })
    : '';
  return base + withUpgrades + t(', plus shipping to {country}.', { country });
}
