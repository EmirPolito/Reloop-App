import { Image, type ImageRef } from "expo-image";

import type { CategoryId } from "@/features/marketplace/types";
import { CATEGORY_COVER_IMAGES } from "@/features/shared/constants";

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
    (Object.keys(CATEGORY_COVER_IMAGES) as CategoryId[]).map(async (id) => {
      try {
        cargadas[id] = await Image.loadAsync(CATEGORY_COVER_IMAGES[id]);
      } catch {
        // Si falla, la tarjeta carga la imagen como siempre
      }
    }),
  ).then(() => undefined);
  return precarga;
}

/** La portada ya cargada si está lista; si no, la imagen del paquete */
export function portadaCategoria(id: CategoryId): ImageRef | number {
  return cargadas[id] ?? CATEGORY_COVER_IMAGES[id];
}
