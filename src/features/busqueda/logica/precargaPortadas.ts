import { Image, type ImageRef } from "expo-image";

import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { TARJETAS_CATEGORIA } from "@/constants/tarjetasCategoria";

/** Portadas ya decodificadas en memoria: al abrir la búsqueda salen al instante */
const cargadas: Partial<Record<CategoryId, ImageRef>> = {};
let precarga: Promise<void> | null = null;

/**
 * Carga una sola vez las portadas de las categorías de la búsqueda. La llama el inicio (de
 * donde se abre la búsqueda): sin esto, cada vez que se abría se volvían a leer y decodificar
 * (y en desarrollo, a descargar del servidor de Metro) y aparecían tarde.
 */
export function precargarPortadasBusqueda(): Promise<void> {
  precarga ??= Promise.all(
    (Object.keys(TARJETAS_CATEGORIA) as CategoryId[]).map(async (id) => {
      try {
        cargadas[id] = await Image.loadAsync(TARJETAS_CATEGORIA[id].imagen);
      } catch {
        // Si falla, la tarjeta carga la imagen como siempre
      }
    }),
  ).then(() => undefined);
  return precarga;
}

/** La portada ya cargada si está lista; si no, la imagen del paquete */
export function portadaCategoria(id: CategoryId): ImageRef | number {
  return cargadas[id] ?? TARJETAS_CATEGORIA[id].imagen;
}
