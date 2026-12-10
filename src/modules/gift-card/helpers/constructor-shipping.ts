/** Budsies Table Rates country configuration snapshot, 2026-12-03. */
export const shippingCountries = (
  'AL,DZ,AD,AO,AI,AR,AM,AW,AU,AT,BH,BD,BB,BY,BE,BM,BT,BA,BR,VG,BN,BG,BF,BI,KH,CM,CA,KY,CF,CL,' +
  'CX,CO,CR,HR,CY,CZ,DK,EG,SV,EE,SZ,FK,FO,FI,FR,GA,GM,GE,DE,GH,GI,GR,GL,GU,GT,GN,HK,HU,IS,IN,' +
  'ID,IE,IL,IT,JM,JP,JO,KZ,KE,KI,XK,KW,KG,LV,LB,LS,LR,LI,LT,LU,MO,MY,MV,MT,MX,MD,MC,ME,MA,MM,' +
  'NA,NR,NL,NC,NZ,NI,NE,NG,MK,NO,OM,PK,PY,PE,PH,PL,PT,PR,QA,RO,RU,RW,RE,SM,SA,SN,RS,SG,SK,SI,' +
  'SB,ZA,KR,ES,LK,SD,SE,CH,ST,TW,TJ,TZ,TH,TG,TO,TN,TM,TV,UM,VI,UG,AE,GB,US,UY,UZ,VU,VA,VN'
).split(',');

export type ConstructorPlush = 'budsie' | 'selfie';
export type ConstructorProduct = ConstructorPlush | 'commission';

export const coverageCountryPhrases: Record<string, string> = {
  AE: 'the United Arab Emirates', CF: 'the Central African Republic', FK: 'the Falkland Islands',
  FO: 'the Faroe Islands', GB: 'the United Kingdom', GM: 'the Gambia', KY: 'the Cayman Islands',
  MV: 'the Maldives', NL: 'the Netherlands', PH: 'the Philippines', SB: 'the Solomon Islands',
  UM: 'the United States Minor Outlying Islands', US: 'the United States', VG: 'the British Virgin Islands',
  VI: 'the U.S. Virgin Islands'
};
