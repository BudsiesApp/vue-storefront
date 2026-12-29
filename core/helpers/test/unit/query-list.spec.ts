import { convertLegacyQueryList, formatQueryList, parseQueryList, readRouteQueryList, restoreListCommas } from '../../query-list';

const list = { name: 'list', legacyNames: ['a', 'b'] };

it('splits pairs on commas and the first dot and ignores malformed pairs', () => {
  expect(parseQueryList('style.first,bad,style.second.v2,.bad,bad.,,size.50.0-100.0'))
    .toEqual([['style', 'first'], ['style', 'second.v2'], ['size', '50.0-100.0']]);
});

it('round-trips reserved URL characters through an encoded address', () => {
  const pairs: [string, string][] = [['style', 'one+two'], ['style', 'three&four'], ['size', 'v.2']];
  const address = new URLSearchParams({ customization: formatQueryList(pairs) }).toString();
  expect(restoreListCommas(address)).toBe('customization=style.one%2Btwo,style.three%26four,size.v.2');
  for (const query of [address, restoreListCommas(address)]) {
    expect(parseQueryList(new URLSearchParams(query).get('customization'))).toEqual(pairs);
  }
});

it('prefers well-formed new pairs per name for route and request queries', () => {
  const query = new URLSearchParams('list=a.new,b.&a=old&b=one&b=&b=two&x=1&x=2');
  const pairs = [['a', 'new'], ['b', 'one'], ['b', 'two']];
  expect(readRouteQueryList({ list: 'a.new,b.', a: 'old', b: ['one', null, '', 'two'], x: ['1', '2'] }, list)).toEqual(pairs);

  convertLegacyQueryList(query, list);
  expect([...query]).toEqual([['x', '1'], ['x', '2'], ['list', 'a.new,b.one,b.two']]);
});

it('omits an empty list', () => {
  const query = new URLSearchParams('a=&x=1');
  convertLegacyQueryList(query, list);
  expect(query.toString()).toBe('x=1');
});

it('restores commas only in the two list parameters', () => {
  expect(restoreListCommas('filters=a.1%2ca.2&ref=a%2Cb&customization=c.d%2Ce.f&my-filters=a%2Cb&?filters=a%2Cb'))
    .toBe('filters=a.1,a.2&ref=a%2Cb&customization=c.d,e.f&my-filters=a%2Cb&?filters=a%2Cb');
});
