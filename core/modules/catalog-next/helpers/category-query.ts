import { formatQueryList, QueryList, readRouteQueryList, RouteQuery } from '@vue-storefront/core/helpers/query-list';

export type CategorySelection = Record<string, string | string[]>;

export const filtersQueryList: QueryList = {
  name: 'filters',
  legacyNames: ['color', 'erin_recommends', 'price', 'size']
};

/** Filter names with the requested value IDs, plus the separate `sort`. */
export function readCategorySelection (query: RouteQuery): CategorySelection {
  const selection: CategorySelection = {};
  for (const [name, value] of readRouteQueryList(query, filtersQueryList)) {
    if (name === 'sort') continue;
    selection[name] = [...(selection[name] || []), value];
  }
  if (query.sort) selection.sort = query.sort as string;
  return selection;
}

/** Applies a new selection to a category query and returns to the first page. */
export function replaceCategorySelection (query: RouteQuery, { sort, ...filters }: CategorySelection): RouteQuery {
  const result = { ...query };
  for (const name of [filtersQueryList.name, ...filtersQueryList.legacyNames, 'sort', 'page']) delete result[name];
  const list = formatQueryList(
    Object.entries(filters).flatMap(([name, values]) => [].concat(values).map((value): [string, string] => [name, value]))
  );
  if (list) result.filters = list;
  if (sort) result.sort = sort;
  return result;
}
