import type { Ref } from "react";

import type { Coordenada } from "./geometria";

/** Alguien visible en el mapa, con lo que hace falta para dibujar su avatar */
export interface PersonaMapa {
  uid: string;
  coordenada: Coordenada;
  nombre: string;
  foto: string | null;
  orbe: number | null;
}

/** La línea que va de mí a una persona */
export interface RutaMapa {
  uid: string;
  puntos: readonly Coordenada[];
  /** Encuentro aceptado: va bien marcada; si no, tenue */
  marcada: boolean;
}

/** Órdenes que la pantalla le da a la cámara del mapa */
export interface ControlMapa {
  /** La cámara vuelve conmigo: yo abajo y el camino al frente */
  seguirme: () => void;
  /** Vuelve a mostrar todo el campus */
  verCampus: () => void;
  /** Encuadra varios puntos a la vez (p. ej. yo y la otra persona) */
  encuadrar: (puntos: readonly Coordenada[]) => void;
}

export interface PropsVistaMapa {
  personas: readonly PersonaMapa[];
  /** Mi propia posición con mi avatar; `null` si no se rastrea */
  yo: PersonaMapa | null;
  /** Dónde estoy, para que la cámara me siga (aunque mi avatar no salga en el mapa) */
  miPosicion: Coordenada | null;
  seleccionada: string | null;
  onSeleccionar: (uid: string | null) => void;
  /** Una línea de mí a cada persona */
  rutas: readonly RutaMapa[];
  /** Lo que tapan los controles flotantes, para centrar en el resto */
  margenSuperior: number;
  margenInferior: number;
  /** Zona de prueba: si está, el mapa muestra solo sus alrededores en vez del campus */
  zona: Coordenada | null;
  isDark: boolean;
  controlRef: Ref<ControlMapa>;
}
