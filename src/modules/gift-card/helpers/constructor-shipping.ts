/** Budsies Table Rates configuration snapshot, 2026-12-03. Amounts are USD cents. */
export const shippingCountries = (
  'AL,DZ,AD,AO,AI,AR,AM,AW,AU,AT,BH,BD,BB,BY,BE,BM,BT,BA,BR,VG,BN,BG,BF,BI,KH,CM,CA,KY,CF,CL,' +
  'CX,CO,CR,HR,CY,CZ,DK,EG,SV,EE,SZ,FK,FO,FI,FR,GA,GM,GE,DE,GH,GI,GR,GL,GU,GT,GN,HK,HU,IS,IN,' +
  'ID,IE,IL,IT,JM,JP,JO,KZ,KE,KI,XK,KW,KG,LV,LB,LS,LR,LI,LT,LU,MO,MY,MV,MT,MX,MD,MC,ME,MA,MM,' +
  'NA,NR,NL,NC,NZ,NI,NE,NG,MK,NO,OM,PK,PY,PE,PH,PL,PT,PR,QA,RO,RU,RW,RE,SM,SA,SN,RS,SG,SK,SI,' +
  'SB,ZA,KR,ES,LK,SD,SE,CH,ST,TW,TJ,TZ,TH,TG,TO,TN,TM,TV,UM,VI,UG,AE,GB,US,UY,UZ,VU,VA,VN'
).split(',');

export type ConstructorPlush = 'budsie' | 'selfie';

const rates: Record<ConstructorPlush, { US: number[], international: number[] }> = {
  budsie: { US: [1595, 2290, 2985, 3580, 4175], international: [2795, 3490, 6090, 6685, 7280] },
  selfie: { US: [695, 895, 1595, 1795, 1895], international: [1595, 1992, 2795, 2895, 3090] }
};

export const coverageCountryPhrases: Record<string, string> = {
  AE: 'the United Arab Emirates', CF: 'the Central African Republic', FK: 'the Falkland Islands',
  FO: 'the Faroe Islands', GB: 'the United Kingdom', GM: 'the Gambia', KY: 'the Cayman Islands',
  MV: 'the Maldives', NL: 'the Netherlands', PH: 'the Philippines', SB: 'the Solomon Islands',
  UM: 'the United States Minor Outlying Islands', US: 'the United States', VG: 'the British Virgin Islands',
  VI: 'the U.S. Virgin Islands'
};

export function getConstructorShipping (plush: ConstructorPlush, quantity: number, country: string): number {
  return rates[plush][country === 'US' ? 'US' : 'international'][quantity - 1];
}
