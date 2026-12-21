import type { FeedStatus } from "@/features/marketplace/hooks/useDatosPublicaciones";
import type { Product } from "@/features/marketplace/logica/tipos";

/**
 * Filas del inicio: los anuncios, las categorías, las destacadas
 * (Premium) y, con su título, las gratis de dos en dos.
 */
export type HomeFeedRow =
  /** Los anuncios (si hay alguno; se quedan aunque haya una categoría elegida) */
  | { type: "ads" }
  | { type: "categories" }
  /** "Todas las publicaciones" (o el nombre de la categoría elegida), sobre las normales */
  | { type: "sectionTitle" }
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
  /** Los anuncios: si hay alguno */
  conAnuncios = true,
): HomeFeedRow[] {
  const rows: HomeFeedRow[] = [
    ...(conAnuncios ? [{ type: "ads" } as const] : []),
    { type: "categories" },
  ];
  if (status === "loading") {
    rows.push({ type: "loading" });
    return rows;
  }
  if (products.length === 0) {
    rows.push({ type: status === "error" ? "error" : "empty" });
    return rows;
  }
  const destacadas = products.filter((p) => conInsignia.has(p.ownerId));
  const gratis = products.filter((p) => !conInsignia.has(p.ownerId));
  if (destacadas.length > 0)
    rows.push({ type: "featured", products: destacadas });
  if (gratis.length > 0) rows.push({ type: "sectionTitle" });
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
