import type { Product } from "./types";

/**
 * Con tantas publicaciones de la misma persona (en la lista que se ve) o más, se agrupan en su
 * tarjeta: al pasar de 3 (desde la cuarta), no desde la tercera.
 */
export const MIN_PARA_TARJETA = 4;

/** Una tarjeta de vendedor, o hasta dos publicaciones sueltas lado a lado */
export type BloqueVendedor =
  | { type: "seller"; ownerId: string; products: Product[] }
  | { type: "products"; products: Product[] };

const POR_FILA = 2;

/**
 * Acomoda una lista de publicaciones en bloques: quien tiene insignia (Premium, en
 * `conInsignia`) y `MIN_PARA_TARJETA` o más publicaciones sale en una sola tarjeta, y esas
 * tarjetas van primero (tienen prioridad); después, el resto de dos en dos. Entre tarjetas y
 * entre publicaciones sueltas se respeta el orden de la lista.
 */
export function agruparPorVendedor(
  products: Product[],
  conInsignia: ReadonlySet<string>,
): BloqueVendedor[] {
  const porDueno = new Map<string, Product[]>();
  for (const product of products) {
    const lista = porDueno.get(product.ownerId);
    if (lista) lista.push(product);
    else porDueno.set(product.ownerId, [product]);
  }

  const bloques: BloqueVendedor[] = [];
  const sueltas: Product[] = [];
  const emitidos = new Set<string>();
  for (const product of products) {
    const suyas = porDueno.get(product.ownerId) ?? [];
    if (suyas.length < MIN_PARA_TARJETA || !conInsignia.has(product.ownerId)) {
      sueltas.push(product);
    } else if (!emitidos.has(product.ownerId)) {
      emitidos.add(product.ownerId);
      bloques.push({
        type: "seller",
        ownerId: product.ownerId,
        products: suyas,
      });
    }
  }
  for (let i = 0; i < sueltas.length; i += POR_FILA) {
    bloques.push({
      type: "products",
      products: sueltas.slice(i, i + POR_FILA),
    });
  }
  return bloques;
}
