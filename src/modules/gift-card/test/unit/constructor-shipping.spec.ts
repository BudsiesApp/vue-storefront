import { getConstructorShipping, shippingCountries } from '../../helpers/constructor-shipping';

describe('constructor shipping', () => {
  it('uses the complete rate table for both domestic and international destinations', () => {
    expect([1, 2, 3, 4, 5].map(q => getConstructorShipping('budsie', q, 'US'))).toEqual([1595, 2290, 2985, 3580, 4175]);
    expect([1, 2, 3, 4, 5].map(q => getConstructorShipping('budsie', q, 'CA'))).toEqual([2795, 3490, 6090, 6685, 7280]);
    expect([1, 2, 3, 4, 5].map(q => getConstructorShipping('selfie', q, 'US'))).toEqual([695, 895, 1595, 1795, 1895]);
    expect([1, 2, 3, 4, 5].map(q => getConstructorShipping('selfie', q, 'CA'))).toEqual([1595, 1992, 2795, 2895, 3090]);
  });

  it('exposes 149 unique country codes without an Other choice', () => {
    const snapshot = (
      'AL,DZ,AD,AO,AI,AR,AM,AW,AU,AT,BH,BD,BB,BY,BE,BM,BT,BA,BR,VG,BN,BG,BF,BI,KH,CM,CA,KY,CF,CL,' +
      'CX,CO,CR,HR,CY,CZ,DK,EG,SV,EE,SZ,FK,FO,FI,FR,GA,GM,GE,DE,GH,GI,GR,GL,GU,GT,GN,HK,HU,IS,IN,' +
      'ID,IE,IL,IT,JM,JP,JO,KZ,KE,KI,XK,KW,KG,LV,LB,LS,LR,LI,LT,LU,MO,MY,MV,MT,MX,MD,MC,ME,MA,MM,' +
      'NA,NR,NL,NC,NZ,NI,NE,NG,MK,NO,OM,PK,PY,PE,PH,PL,PT,PR,QA,RO,RU,RW,RE,SM,SA,SN,RS,SG,SK,SI,' +
      'SB,ZA,KR,ES,LK,SD,SE,CH,ST,TW,TJ,TZ,TH,TG,TO,TN,TM,TV,UM,VI,UG,AE,GB,US,UY,UZ,VU,VA,VN'
    ).split(',');
    expect(new Set(shippingCountries)).toEqual(new Set(snapshot));
    expect(shippingCountries).toHaveLength(149);
    expect(shippingCountries).toContain('US');
    expect(shippingCountries).not.toContain('Other');
  });
});
