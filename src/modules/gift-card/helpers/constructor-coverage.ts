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
  const phrase = coverageCountryPhrases[countryCode];
  const country = phrase ? t(phrase) : countryName;
  const key = !upgrades.length
    ? 'Covers {quantity} {plush}, plus shipping to {country}.'
    : quantity === 1
      ? 'Covers {quantity} {plush} with {upgrades}, plus shipping to {country}.'
      : 'Covers {quantity} {plush}, each with {upgrades}, plus shipping to {country}.';
  return t(key, {
    quantity: t(words[quantity - 1]),
    plush: t(name),
    upgrades: upgrades.join(t(' and ')),
    country
  });
}
