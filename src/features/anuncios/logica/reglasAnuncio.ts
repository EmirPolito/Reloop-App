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
