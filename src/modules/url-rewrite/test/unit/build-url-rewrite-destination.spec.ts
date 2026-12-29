import { buildUrlRewriteDestination } from '../../helpers/build-url-rewrite-destination';

it.each([
  ['normalizes the pathname and merges only request keys absent from the target',
    '/create?x=1&x=2#details', 'x=3&utm_source=a%2Bb', '/create/?x=1&x=2&utm_source=a%2Bb#details'],
  ['converts a legacy target without a request query',
    'create?front_design=paw&page=2', '', '/create/?page=2&customization=front_design.paw'],
  ['keeps a target without a query', 'create', '', '/create/'],
  ['lets the target win across formats',
    '/create?front_design=paw&page=2', 'customization=front_design.star&page=3', '/create/?page=2&customization=front_design.paw'],
  ['adds independent options from one visitor list',
    '/create?customization=front_design.paw&x=target#details',
    'customization=back_design.heart%2Cfront_design.other%2Cback_design.star&x=request&utm_source=test',
    '/create/?x=target&customization=front_design.paw,back_design.heart,back_design.star&utm_source=test#details'],
  ['adds independent legacy options',
    '/create?customization=front_design.paw', 'back_design=heart&front_design=other',
    '/create/?customization=front_design.paw,back_design.heart'],
  ['keeps every target value of an option',
    '/create?style=ignored&back_design=one&back_design=two', 'back_design=three',
    '/create/?style=ignored&customization=back_design.one,back_design.two'],
  ['adds the visitor design to a target without one',
    '/create', 'customization=back_design.heart', '/create/?customization=back_design.heart'],
  ['shows literal commas in filters and leaves other values alone',
    '/c/pillows', 'filters=color.12%2Csize.34&ref=a%2Cb', '/c/pillows/?filters=color.12,size.34&ref=a%2Cb'],
  ['keeps reserved characters in selections encoded',
    '/create?front_design=a%26b', 'back_design=c%2Bd', '/create/?customization=front_design.a%26b,back_design.c%2Bd'],
  ['preserves an unrelated question-mark-prefixed request key',
    '/create?front_design=paw', 'utm_source=test&?front_design=other',
    '/create/?customization=front_design.paw&utm_source=test&?front_design=other']
])('%s', (_name, target, query, destination) => {
  expect(buildUrlRewriteDestination(target, query)).toBe(destination);
});

it('works in an SSR sandbox without URLSearchParams', () => {
  const original = global.URLSearchParams;
  try {
    (global as any).URLSearchParams = undefined;
    expect(buildUrlRewriteDestination('create?front_design=paw', 'utm_source=test'))
      .toBe('/create/?customization=front_design.paw&utm_source=test');
  } finally {
    global.URLSearchParams = original;
  }
});
