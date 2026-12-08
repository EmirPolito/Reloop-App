import type { Coordenada } from "./geometria";

/** Qué permite el sistema (iPhone/Android) respecto a la ubicación */
export type PermisoSistema =
  /** Aún no se ha preguntado */
  | "pendiente"
  | "concedido"
  /** Lo negó, pero el sistema todavía deja preguntar */
  | "denegado"
  /** Lo negó para siempre: solo se cambia en Ajustes del teléfono */
  | "bloqueado";

/**
 * Lo que la persona decidió en ReLoop (se guarda en `usuarios/{uid}/mapa/config`, privado).
 * Es independiente del permiso del sistema y de si está visible en este momento.
 */
export interface ConfigMapa {
  /** Aceptó aparecer en el mapa al menos una vez: desbloquea el interruptor del perfil */
  consentimiento: boolean;
  /** Aparece (y se rastrea) ahora mismo */
  visible: boolean;
}

/** Posición de alguien en el campus mientras es visible */
export interface UbicacionVisible {
  uid: string;
  coordenada: Coordenada;
  /** Metros de incertidumbre que reportó el GPS */
  precision: number;
  /** Cuándo se tomó (ms) */
  actualizadaEn: number;
  /** Publicaciones y opciones suyas que no quiere mostrar en el mapa */
  ocultos: string[];
}

export type EstadoEncuentro =
  | "pendiente"
  | "aceptado"
  | "rechazado"
  | "cancelado"
  | "finalizado";

/** Quedar en persona para una compra: solicitud, aceptación y seguimiento */
export interface Encuentro {
  id: string;
  compradorId: string;
  vendedorId: string;
  productId: string;
  productName: string;
  /** Punto del campus acordado para verse */
  punto: Coordenada;
  estado: EstadoEncuentro;
  creadoEn: number;
  actualizadoEn: number;
}

/** Los datos para pedir un encuentro nuevo */
export interface NuevoEncuentro {
  vendedorId: string;
  productId: string;
  productName: string;
  punto: Coordenada;
}
