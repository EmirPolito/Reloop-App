import { categoryFor } from "./categorias";
import type { CategoryId, Product } from "./tipos";

export interface FeedFilters {
  query: string;
  category: CategoryId | null;
}

export type FiltersAction =
  | { type: "queryChanged"; query: string }
  | { type: "categoryToggled"; category: CategoryId }
  | { type: "categoryCleared" }
  | { type: "filtersCleared" };

export const NO_FILTERS: FeedFilters = { query: "", category: null };

export function filtersReducer(
  filters: FeedFilters,
  action: FiltersAction,
): FeedFilters {
  switch (action.type) {
    case "queryChanged":
      return { ...filters, query: action.query };

    case "categoryToggled":
      return {
        ...filters,
        category: filters.category === action.category ? null : action.category,
      };

    case "categoryCleared":
      return filters.category === null
        ? filters
        : { ...filters, category: null };

    case "filtersCleared":
      return filters.query === "" && filters.category === null
        ? filters
        : NO_FILTERS;
  }
}

/**
 * Productos que coinciden con la categoría activa y con el texto buscado (título,
 * descripción, vendedor y categoría). Un texto que empieza con "@" busca personas, no
 * productos, así que no filtra el feed.
 */
export function filterProducts(
  products: Product[],
  { query, category }: FeedFilters,
): Product[] {
  const trimmed = query.trim();
  const normalizedQuery = trimmed.startsWith("@")
    ? ""
    : trimmed.toLocaleLowerCase();
  return products.filter((product) => {
    if (category && product.category !== category) return false;
    return (
      !normalizedQuery ||
      `${product.name} ${product.description} ${product.seller} ${categoryFor(product.category).label}`
        .toLocaleLowerCase()
        .includes(normalizedQuery)
    );
  });
}

/**
 * Pone primero las publicaciones de quienes tienen Premium, conservando el orden de siempre
 * dentro de cada grupo.
 */
export function premiumPrimero(
  products: Product[],
  premiumOwners: ReadonlySet<string>,
): Product[] {
  if (premiumOwners.size === 0) return products;
  return [
    ...products.filter((product) => premiumOwners.has(product.ownerId)),
    ...products.filter((product) => !premiumOwners.has(product.ownerId)),
  ];
}

/**
 * Lo más destacado: primero las mejor calificadas; a igual calificación, las que tienen más
 * reseñas y luego las más recientes. Las que no tienen calificación cuentan como 0.
 */
export function destacadas(
  products: readonly Product[],
  max: number,
): Product[] {
  return [...products]
    .sort(
      (a, b) =>
        (b.rating ?? 0) - (a.rating ?? 0) ||
        b.reviewCount - a.reviewCount ||
        b.createdAt - a.createdAt,
    )
    .slice(0, max);
}
