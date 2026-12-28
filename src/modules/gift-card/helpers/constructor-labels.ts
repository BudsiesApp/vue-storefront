import { ConstructorProduct, countryPhrases } from './constructor-shipping';
import { petsiesProductById } from './petsies-constructor-products';

const countries: { code: string, name: string }[] = require('@vue-storefront/i18n/resource/countries.json');

export const constructorBundleSkus: Record<ConstructorProduct, string> = {
  budsie: 'CustomBudsie1_bundle',
  selfie: 'CustomSelfie_bundle',
  commission: 'specialtyCommission_bundle'
};

export const constructorPlushNames: Record<Exclude<ConstructorProduct, 'commission'>, { one: string, many: string }> = {
  budsie: { one: 'Budsie', many: 'Budsies' },
  selfie: { one: 'Selfie', many: 'Selfies' }
};

export const constructorUpgradeNames: Record<string, Record<string, string>> = {
  budsie: {
    faux_furs: 'Faux Fur Fabrics',
    sneak_peek: 'Sneak Peek + Design Guarantee'
  },
  selfie: {
    sneak_peek: 'Sneak Peek',
    recordable_voice: 'Voice Recorder + Sewn-in Pouch'
  }
};

export function constructorProductBySku (sku: string): ConstructorProduct | undefined {
  return (Object.keys(constructorBundleSkus) as ConstructorProduct[]).find(product => constructorBundleSkus[product] === sku);
}

/** Translation key and values for a covered quantity, such as "1 Selfie" or "2 Budsies". */
export function constructorQuantityPhrase (product: string, quantity: number): { key: string, values: Record<string, string | number> } {
  const petsies = petsiesProductById(product);
  if (petsies) {
    return { key: quantity > 1 ? petsies.quantityPhrases.many : petsies.quantityPhrases.one, values: { quantity } };
  }
  if (product === 'commission') {
    return { key: quantity > 1 ? '{quantity} Specialty Commissions' : '{quantity} Specialty Commission', values: { quantity } };
  }
  const names = constructorPlushNames[product as Exclude<ConstructorProduct, 'commission'>];
  return { key: '{quantity} {plush}', values: { quantity, plush: quantity > 1 ? names.many : names.one } };
}

/** Country as the constructor words it: "the United States" where a phrase exists, otherwise its name. */
export function constructorCountryPhrase (code: string): string {
  return countryPhrases[code] || (countries.find(country => country.code === code) as { name: string }).name;
}
