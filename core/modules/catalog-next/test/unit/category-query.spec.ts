import { readCategorySelection, replaceCategorySelection } from '../../helpers/category-query';

it('reads filters and sort in both formats, preferring the list per filter', () => {
  expect(readCategorySelection({
    filters: 'color.12,color.15,price.50.0-100.0,bad,sort.other',
    color: '17',
    size: ['34', '36'],
    sort: 'final_price:desc',
    page: '2',
    utm_source: 'example'
  })).toEqual({
    color: ['12', '15'],
    price: ['50.0-100.0'],
    size: ['34', '36'],
    sort: 'final_price:desc'
  });
});

it('writes one list, drops the page and legacy names and keeps unrelated parameters', () => {
  const query = { filters: 'color.12', size: '34', sort: 'final_price', page: '3', utm_source: 'example' };
  expect(replaceCategorySelection(query, { color: ['12', '15'], price: '0.0-50.0', sort: 'updated_at:desc' }))
    .toEqual({ filters: 'color.12,color.15,price.0.0-50.0', sort: 'updated_at:desc', utm_source: 'example' });
  expect(replaceCategorySelection(query, {})).toEqual({ utm_source: 'example' });
});
