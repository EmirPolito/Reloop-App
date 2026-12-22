/** Un anuncio como lo usa la app (`anuncios/{id}` en Firestore) */
export interface Anuncio {
  id: string;
  ownerId: string;
  titulo: string;
  descripcion: string;
  /** A dónde lleva tocar el anuncio */
  link: string;
  /** La imagen de fondo, ya subida */
  imagenUrl: string;
  /** Cuándo se creó (ms) */
  creadoEn: number;
}

/** Los que da Premium en cada mes del calendario (se renuevan el día 1) */
export const ANUNCIOS_POR_MES = 8;

/** Cuánto sale cada anuncio en el inicio desde que se crea: 48 horas */
export const VIDA_ANUNCIO_MS = 48 * 60 * 60 * 1000;

/**
 * Si todavía sale en el inicio. Uno recién creado aún no trae la hora del servidor
 * (`creadoEn` 0) y también sale.
 */
export function anuncioVigente(anuncio: Anuncio, ahora: number): boolean {
  return anuncio.creadoEn === 0 || ahora - anuncio.creadoEn < VIDA_ANUNCIO_MS;
}

/** Cuándo deja de salir el próximo de los que siguen saliendo (ms); `null` si ninguno vence */
export function proximoVencimientoAnuncio(
  anuncios: readonly Anuncio[],
  ahora: number,
): number | null {
  let proximo: number | null = null;
  for (const anuncio of anuncios) {
    if (anuncio.creadoEn === 0 || !anuncioVigente(anuncio, ahora)) continue;
    const vence = anuncio.creadoEn + VIDA_ANUNCIO_MS;
    if (proximo === null || vence < proximo) proximo = vence;
  }
  return proximo;
}

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/**
 * Los que le quedan a `uid` este mes. Cuentan los suyos desde el día 1 (hora local); uno recién
 * creado aún no trae la hora del servidor (`creadoEn` 0) y también cuenta.
 */
export function anunciosRestantes(
  anuncios: readonly Anuncio[],
  uid: string,
  ahora: number,
): number {
  const fecha = new Date(ahora);
  const inicioMes = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    1,
  ).getTime();
  const usados = anuncios.filter(
    (anuncio) =>
      anuncio.ownerId === uid &&
      (anuncio.creadoEn === 0 || anuncio.creadoEn >= inicioMes),
  ).length;
  return Math.max(ANUNCIOS_POR_MES - usados, 0);
}

/** "1 de enero": cuándo se renuevan */
export function renovacionAnuncios(ahora: number): string {
  const fecha = new Date(ahora);
  return `1 de ${MESES[(fecha.getMonth() + 1) % 12]}`;
}

export const LARGO_TITULO = 40;
export const LARGO_DESCRIPCION = 120;
export const LARGO_LINK = 300;

/** Lo que se va llenando en el formulario */
export interface BorradorAnuncio {
  /** La imagen elegida, aún sin subir */
  foto: string | null;
  titulo: string;
  descripcion: string;
  link: string;
}

export const BORRADOR_VACIO: BorradorAnuncio = {
  foto: null,
  titulo: "",
  descripcion: "",
  link: "",
};

/**
 * El link listo para guardar: sin espacios, siempre con https (si no trae, se le pone; uno con
 * http pasa a https). `null` si no parece un link (sin dominio con punto o con espacios).
 */
export function normalizarLink(texto: string): string | null {
  const limpio = texto.trim();
  if (!limpio || /\s/.test(limpio)) return null;
  const conEsquema = /^https?:\/\//i.test(limpio)
    ? limpio.replace(/^http:\/\//i, "https://")
    : `https://${limpio}`;
  if (!/^https:\/\/[^/.]+\.[^/]+/i.test(conEsquema)) return null;
  return conEsquema.length <= LARGO_LINK ? conEsquema : null;
}

export type ResultadoAnuncio =
  | {
      valido: true;
      foto: string;
      datos: Pick<Anuncio, "titulo" | "descripcion" | "link">;
    }
  | { valido: false; titulo: string; mensaje: string };

/** Revisa el borrador antes de subir nada; devuelve los textos ya limpios para guardar */
export function validarAnuncio(borrador: BorradorAnuncio): ResultadoAnuncio {
  const titulo = borrador.titulo.trim();
  const descripcion = borrador.descripcion.trim();
  if (!borrador.foto) {
    return {
      valido: false,
      titulo: "Falta la imagen",
      mensaje: "Elige la imagen de fondo del anuncio.",
    };
  }
  if (!titulo) {
    return {
      valido: false,
      titulo: "Falta el título",
      mensaje: "Escribe el título del anuncio.",
    };
  }
  const link = normalizarLink(borrador.link);
  if (!link) {
    return {
      valido: false,
      titulo: "Revisa el link",
      mensaje:
        "Escribe el link a donde lleva tu anuncio, por ejemplo instagram.com/tu_cuenta.",
    };
  }
  return {
    valido: true,
    foto: borrador.foto,
    datos: {
      titulo: titulo.slice(0, LARGO_TITULO),
      descripcion: descripcion.slice(0, LARGO_DESCRIPCION),
      link,
    },
  };
}
