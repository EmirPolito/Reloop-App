import type { FeedStatus } from "@/features/marketplace/hooks/useDatosPublicaciones";
import type { Product } from "@/features/marketplace/logica/tipos";

/** Filas del inicio: arriba, categorías, anuncios, las destacadas (Premium), el título de sección y las gratis de dos en dos. */
export type HomeFeedRow =
  /** El buscador (el header va fijo, fuera de la lista) */
  | { type: "intro" }
  | { type: "banner" }
  | { type: "categories" }
  /** `count`: publicaciones mostradas (`null` mientras cargan) */
  | { type: "sectionTitle"; count: number | null }
  /** Publicaciones de cuenta gratis, de dos en dos */
  | { type: "products"; products: Product[] }
  /** Destacadas: las de quienes tienen Premium, en una fila con desplazamiento lateral */
  | { type: "featured"; products: Product[] }
  /** Modo "@" del buscador: resultados de personas en lugar del feed */
  | { type: "users"; term: string }
  | { type: "empty" }
  | { type: "loading" }
  | { type: "error" };

/** Publicaciones gratis por fila */
const POR_FILA = 2;

export function buildHomeFeedRows(
  products: Product[],
  status: FeedStatus,
  /** Quienes tienen insignia (Premium): sus publicaciones van en las destacadas */
  conInsignia: ReadonlySet<string>,
  /** Los anuncios se esconden mientras hay una categoría elegida */
  conAnuncios = true,
): HomeFeedRow[] {
  const rows: HomeFeedRow[] = [
    { type: "intro" },
    { type: "categories" },
    ...(conAnuncios ? [{ type: "banner" } as const] : []),
  ];
  if (status === "loading") {
    rows.push({ type: "sectionTitle", count: null }, { type: "loading" });
    return rows;
  }
  if (products.length === 0) {
    rows.push(
      { type: "sectionTitle", count: 0 },
      { type: status === "error" ? "error" : "empty" },
    );
    return rows;
  }
  const destacadas = products.filter((p) => conInsignia.has(p.ownerId));
  const gratis = products.filter((p) => !conInsignia.has(p.ownerId));
  if (destacadas.length > 0)
    rows.push({ type: "featured", products: destacadas });
  // Con solo destacadas, no va el título de una lista vacía
  if (gratis.length > 0)
    rows.push({ type: "sectionTitle", count: gratis.length });
  for (let i = 0; i < gratis.length; i += POR_FILA) {
    rows.push({ type: "products", products: gratis.slice(i, i + POR_FILA) });
  }
  return rows;
}

/** Filas del modo "@": solo los resultados de personas (sin anuncios ni categorías). */
export function buildUserSearchRows(term: string): HomeFeedRow[] {
  return [{ type: "users", term }];
}

export function homeRowKey(row: HomeFeedRow, index: number): string {
  if (row.type === "products")
    return `products-${row.products[0]?.id ?? index}`;
  if (row.type === "featured") return "featured";
  return row.type;
}
