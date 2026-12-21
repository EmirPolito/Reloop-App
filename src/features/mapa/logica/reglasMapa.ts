import type { DocumentData } from "firebase/firestore";

import type { Product } from "@/features/marketplace/logica/tipos";
import { toMillis } from "@/lib/valoresFirestore";
import { estaEnCajaDelCampus } from "./campus";
import { distanciaMetros, type Coordenada } from "./geometria";
import type {
  ConfigMapa,
  Encuentro,
  EstadoEncuentro,
  UbicacionVisible,
} from "./tiposMapa";

/** Cuánto dura una posición publicada si no se renueva (las reglas permiten hasta 5 min) */
export const VIGENCIA_UBICACION_MS = 2 * 60 * 1000;
/** Pasado este tiempo sin renovarse, una posición ya no se muestra aunque siga guardada */
export const OBSOLETA_UBICACION_MS = 100 * 1000;
/** Cada cuánto se renueva la posición aunque la persona no se mueva */
export const RENOVAR_UBICACION_MS = 45 * 1000;

/** Config de mapa tal como la guarda `usuarios/{uid}/mapa/config`; sin documento, nada activado */
export const CONFIG_SIN_ACTIVAR: ConfigMapa = {
  consentimiento: false,
  visible: false,
};

export function mapConfigMapa(data: DocumentData | undefined): ConfigMapa {
  if (!data) return CONFIG_SIN_ACTIVAR;
  const consentimiento = data.consentimiento === true;
  return { consentimiento, visible: consentimiento && data.visible === true };
}

function leerCoordenada(valor: unknown): Coordenada | null {
  if (typeof valor !== "object" || valor === null) return null;
  const { lat, lng } = valor as { lat?: unknown; lng?: unknown };
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

/** Posición de `ubicaciones/{uid}`; `null` si está mal formada o fuera de la caja del campus */
export function mapUbicacion(
  uid: string,
  data: DocumentData | undefined,
): UbicacionVisible | null {
  const coordenada = leerCoordenada(data);
  if (!data || !coordenada || !estaEnCajaDelCampus(coordenada)) return null;
  return {
    uid,
    coordenada,
    precision: typeof data.precision === "number" ? data.precision : 0,
    actualizadaEn: toMillis(data.actualizadaEn),
    ocultos: Array.isArray(data.ocultos) ? data.ocultos.filter((id) => typeof id === "string") : [],
  };
}

/** Una posición vieja (la persona cerró la app o perdió señal) no se enseña como actual */
export function ubicacionVigente(
  ubicacion: UbicacionVisible,
  ahora: number,
): boolean {
  return ahora - ubicacion.actualizadaEn <= OBSOLETA_UBICACION_MS;
}

const ESTADOS: EstadoEncuentro[] = [
  "pendiente",
  "aceptado",
  "rechazado",
  "cancelado",
  "finalizado",
];

export function mapEncuentro(
  id: string,
  data: DocumentData | undefined,
): Encuentro | null {
  const punto = leerCoordenada(data?.punto);
  if (
    !data ||
    !punto ||
    !ESTADOS.includes(data.estado) ||
    typeof data.compradorId !== "string" ||
    typeof data.vendedorId !== "string" ||
    typeof data.productId !== "string"
  ) {
    return null;
  }
  return {
    id,
    compradorId: data.compradorId,
    vendedorId: data.vendedorId,
    productId: data.productId,
    productName: typeof data.productName === "string" ? data.productName : "",
    punto,
    estado: data.estado,
    creadoEn: toMillis(data.creadoEn),
    actualizadoEn: toMillis(data.actualizadoEn),
  };
}

/**
 * Quién puede mover un encuentro de un estado a otro (las reglas de Firestore exigen lo
 * mismo): el vendedor acepta o rechaza; el comprador retira su solicitud; una vez aceptado,
 * cualquiera de los dos lo cancela o lo da por terminado. Lo demás es final.
 */
export function transicionPermitida(
  encuentro: Pick<Encuentro, "estado" | "compradorId" | "vendedorId">,
  hacia: EstadoEncuentro,
  uid: string,
): boolean {
  const esComprador = uid === encuentro.compradorId;
  const esVendedor = uid === encuentro.vendedorId;
  switch (encuentro.estado) {
    case "pendiente":
      if (hacia === "aceptado" || hacia === "rechazado") return esVendedor;
      return hacia === "cancelado" && esComprador;
    case "aceptado":
      return (
        (hacia === "cancelado" || hacia === "finalizado") &&
        (esComprador || esVendedor)
      );
    default:
      return false;
  }
}

/** Un encuentro sigue abierto mientras espera respuesta o está en marcha */
export function encuentroAbierto(encuentro: Encuentro): boolean {
  return encuentro.estado === "pendiente" || encuentro.estado === "aceptado";
}

/** El otro participante del encuentro */
export function otraPersona(encuentro: Encuentro, uid: string): string {
  return encuentro.compradorId === uid
    ? encuentro.vendedorId
    : encuentro.compradorId;
}

/**
 * Los encuentros que muestra el mapa, uno por persona: primero los que están en marcha y, entre
 * iguales, el más reciente.
 */
export function encuentrosVigentes(encuentros: readonly Encuentro[], uid: string): Encuentro[] {
  const enMarcha = (e: Encuentro) => Number(e.estado === "aceptado");
  const vistos = new Set<string>();
  return encuentros
    .filter(encuentroAbierto)
    .sort((a, b) => enMarcha(b) - enMarcha(a) || b.actualizadoEn - a.actualizadoEn)
    .filter((e) => !vistos.has(otraPersona(e, uid)) && vistos.add(otraPersona(e, uid)));
}

export interface SeleccionEntregas {
  /** Personas cuya ruta se ve en el mapa */
  elegidas: string[];
  /** De quién es el panel */
  enPanel: string | null;
}

/**
 * Al tocar a alguien: se suma a las rutas que se ven y pasa al panel. Tocar a quien ya está en el
 * panel quita su ruta, salvo que sea la única.
 */
export function tocarEntrega({ elegidas, enPanel }: SeleccionEntregas, id: string): SeleccionEntregas {
  if (!elegidas.includes(id)) return { elegidas: [...elegidas, id], enPanel: id };
  if (id !== enPanel || elegidas.length === 1) return { elegidas, enPanel: id };
  const quedan = elegidas.filter((otra) => otra !== id);
  return { elegidas: quedan, enPanel: quedan[quedan.length - 1] };
}

/** Redondea a ~1 m (5 decimales): nadie necesita más precisión y no se guarda de más */
export function redondearCoordenada(valor: number): number {
  return Math.round(valor * 1e5) / 1e5;
}

/** Cuándo vale la pena escribir otra posición en Firestore (menos escrituras, menos batería) */
export interface CriterioPublicacion {
  /** No publicar más seguido que esto salvo que se haya movido bastante */
  minimoMs: number;
  /** Movimiento que justifica publicar sin esperar a `minimoMs` ya cumplido */
  minimoMetros: number;
  /** Publicar aunque no se mueva, para que la posición no caduque */
  renovarMs: number;
}

export const CRITERIO_VISIBLE: CriterioPublicacion = {
  minimoMs: 10_000,
  minimoMetros: 8,
  renovarMs: RENOVAR_UBICACION_MS,
};

export const CRITERIO_ENCUENTRO: CriterioPublicacion = {
  minimoMs: 4_000,
  minimoMetros: 4,
  renovarMs: 20_000,
};

/** Precisión del GPS por encima de la cual (peor) una lectura no se publica, en metros */
export const PRECISION_MAXIMA_M = 80;

export function debePublicar(
  ultima: { coordenada: Coordenada; momento: number } | null,
  nueva: Coordenada,
  ahora: number,
  criterio: CriterioPublicacion,
): boolean {
  if (!ultima) return true;
  const transcurrido = ahora - ultima.momento;
  if (transcurrido >= criterio.renovarMs) return true;
  return (
    transcurrido >= criterio.minimoMs &&
    distanciaMetros(ultima.coordenada, nueva) >= criterio.minimoMetros
  );
}

/** Cabe en el documento del encuentro (así lo exigen las reglas) */
const LARGO_PEDIDO = 60;

/** Lo pedido en un texto: "Libro, 2 Calculadora" o, si no cabe, "Libro y 2 más" */
export function nombrePedido(lineas: readonly { nombre: string; cantidad: number }[]): string {
  const nombres = lineas.map(({ nombre, cantidad }) => (cantidad > 1 ? `${cantidad} ${nombre}` : nombre));
  const todos = nombres.join(", ");
  const texto =
    todos.length <= LARGO_PEDIDO || nombres.length === 1
      ? todos
      : `${nombres[0]} y ${nombres.length - 1} más`;
  return texto.slice(0, LARGO_PEDIDO);
}

/** Se entrega en persona dentro del campus: todo menos los servicios (son digitales, como el streaming) */
export function seEntregaEnCampus(producto: Pick<Product, "category" | "availableQuantity">): boolean {
  return producto.category !== "servicio" && producto.availableQuantity > 0;
}

/** Cómo se nombra una opción entre lo que alguien oculta del mapa */
export function idOpcion(productId: string, opcionId: string): string {
  return `${productId}/${opcionId}`;
}

/** Lo que alguien eligió mostrar en el mapa, guardado en su teléfono */
export interface EleccionMapa {
  /** Publicaciones que sí muestra; las que no están aquí empiezan apagadas */
  mostradas: string[];
  /** De ellas, las opciones que apagó */
  opcionesOcultas: string[];
}

/** Lo que no se ve en el mapa: toda publicación que su dueño no eligió, y las opciones que apagó */
export function ocultosSegun(
  productos: readonly Pick<Product, "id" | "options">[],
  { mostradas, opcionesOcultas }: EleccionMapa,
): string[] {
  const opciones = productos.flatMap((p) => p.options.map((o) => idOpcion(p.id, o.id)));
  return [
    ...productos.map((p) => p.id).filter((id) => !mostradas.includes(id)),
    ...opciones.filter((id) => opcionesOcultas.includes(id)),
  ];
}

/** La elección nueva a partir de lo que dejó oculto; lo que hoy no está disponible se conserva */
export function elegirMostrar(
  productos: readonly Pick<Product, "id">[],
  previa: EleccionMapa,
  ocultos: readonly string[],
): EleccionMapa {
  const ids = productos.map((p) => p.id);
  return {
    mostradas: [
      ...previa.mostradas.filter((id) => !ids.includes(id)),
      ...ids.filter((id) => !ocultos.includes(id)),
    ],
    opcionesOcultas: ocultos.filter((id) => !ids.includes(id)),
  };
}

/** Lo que alguien ofrece en el mapa: se entrega en el campus y no lo ocultó (ni todas sus opciones) */
export function productosEnMapa(productos: readonly Product[], ocultos: readonly string[]): Product[] {
  return productos.filter(seEntregaEnCampus).flatMap((producto) => {
    if (ocultos.includes(producto.id)) return [];
    if (producto.options.length === 0) return [producto];
    const options = producto.options.filter((o) => !ocultos.includes(idOpcion(producto.id, o.id)));
    return options.length > 0 ? [{ ...producto, options }] : [];
  });
}
