import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { Platform } from "react-native";

import { useMarketplaceState } from "@/features/marketplace/logica/ProveedorPublicaciones";
import type { Product } from "@/features/marketplace/logica/tipos";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useRequiredContext } from "@/hooks/useContextoObligatorio";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { useRastreo, type PosicionPropia, type SenalGps } from "../hooks/useRastreo";
import {
  usePermisoUbicacion,
  type ResultadoPermiso,
} from "../hooks/usePermisoUbicacion";
import { subscribeEncuentros } from "./repositorioEncuentros";
import {
  activarVisibilidad,
  ocultarVisibilidad,
  subscribeConfigMapa,
  subscribeMiembroUtsv,
} from "./repositorioMapa";
import {
  CONFIG_SIN_ACTIVAR,
  elegirMostrar,
  ocultosSegun,
  productosEnMapa,
  seEntregaEnCampus,
  type EleccionMapa,
} from "./reglasMapa";
import type {
  ConfigMapa,
  Encuentro,
  PermisoSistema,
} from "./tiposMapa";

interface EstadoMapa {
  /** El mapa nativo no existe en la web */
  soportado: boolean;
  /** Aún no se sabe si es miembro ni qué decidió */
  cargando: boolean;
  esMiembro: boolean;
  config: ConfigMapa;
  /** Apagó el interruptor del perfil: al abrir el mapa se le vuelve a preguntar */
  preguntarAlVolver: boolean;
  permiso: PermisoSistema;
  serviciosActivos: boolean;
  /** Alguien puede verte: estás visible y muestras algo, o tienes un encuentro */
  apareces: boolean;
  /** Última posición propia (solo mientras se rastrea) */
  posicion: PosicionPropia | null;
  senal: SenalGps;
  encuentros: Encuentro[];
  /** Mis publicaciones que se entregan en el campus */
  misPublicaciones: Product[];
  /** De ellas, las que (o cuyas opciones) no elegí mostrar; `null` mientras se leen */
  ocultos: readonly string[] | null;
}

/** Cómo terminó el intento de aparecer en el mapa */
export type ResultadoActivacion = ResultadoPermiso | "ok" | "error";

interface AccionesMapa {
  /**
   * Pide el permiso del sistema si hace falta y, si lo dan, registra el consentimiento y se
   * hace visible. Sirve para la primera vez y para volver a aparecer.
   */
  mostrarme: () => Promise<ResultadoActivacion>;
  /** Deja de ser visible: desaparece del mapa y se deja de rastrear */
  ocultarme: (preguntarAlVolver?: boolean) => Promise<boolean>;
  /** Solo el permiso del sistema, sin cambiar si la persona está visible */
  pedirPermiso: () => Promise<ResultadoPermiso>;
  abrirAjustes: () => void;
  /** Guarda qué publicaciones y opciones no se muestran en el mapa */
  guardarOcultos: (ocultos: string[]) => void;
}

const EstadoContext = createContext<EstadoMapa | null>(null);
const AccionesContext = createContext<AccionesMapa | null>(null);

function claveEleccion(uid: string): string {
  return `mapa:mostrar:${uid}`;
}

/** Nadie sale en el mapa hasta que elige qué mostrar */
const SIN_ELEGIR: EleccionMapa = { mostradas: [], opcionesOcultas: [] };

/** Marca en el teléfono: apagó el interruptor del perfil */
function clavePreguntar(uid: string): string {
  return `mapa:preguntar:${uid}`;
}

const SOPORTADO = Platform.OS !== "web";

/**
 * Todo lo del mapa del campus que debe vivir mientras haya sesión: si la persona es miembro
 * UTSV, lo que aceptó, el permiso del sistema, el seguimiento de su posición y sus encuentros.
 * Sin ser miembro no se abre ninguna suscripción más que la de membresía; sin aceptar, no se
 * lee el GPS.
 */
export function MapaProvider({ children }: PropsWithChildren) {
  const { uid } = useSessionUser();
  const [esMiembro, setEsMiembro] = useState<boolean | null>(null);
  const [config, setConfig] = useState<ConfigMapa | null>(null);
  const [encuentros, setEncuentros] = useState<Encuentro[]>([]);

  useEffect(
    () =>
      subscribeMiembroUtsv(uid, setEsMiembro, (error) => {
        console.warn("No se pudo leer la lista del mapa.", describeFirestoreError(error));
        setEsMiembro(false);
      }),
    [uid],
  );

  const miembro = esMiembro === true;

  useEffect(() => {
    if (!miembro) return;
    const cancelarConfig = subscribeConfigMapa(uid, setConfig, (error) =>
      console.warn("No se pudo leer el mapa.", describeFirestoreError(error)),
    );
    const cancelarEncuentros = subscribeEncuentros(uid, setEncuentros, (error) =>
      console.warn("No se pudieron leer los encuentros.", describeFirestoreError(error)),
    );
    return () => {
      cancelarConfig();
      cancelarEncuentros();
    };
  }, [miembro, uid]);

  const [pregunta, setPregunta] = useState<{ uid: string; si: boolean } | null>(null);
  useEffect(() => {
    let vigente = true;
    AsyncStorage.getItem(clavePreguntar(uid))
      .catch(() => null)
      .then((marca) => {
        if (vigente) setPregunta({ uid, si: marca !== null });
      });
    return () => {
      vigente = false;
    };
  }, [uid]);
  const preguntarAlVolver = pregunta?.uid === uid ? pregunta.si : null;
  const recordarPregunta = useCallback(
    (si: boolean) => {
      setPregunta({ uid, si });
      const guardado = si
        ? AsyncStorage.setItem(clavePreguntar(uid), "1")
        : AsyncStorage.removeItem(clavePreguntar(uid));
      guardado.catch((error) => console.warn("No se pudo guardar la preferencia del mapa.", error));
    },
    [uid],
  );

  const configActual = miembro ? (config ?? CONFIG_SIN_ACTIVAR) : CONFIG_SIN_ACTIVAR;
  const encuentrosActuales = useMemo(
    () => (miembro ? encuentros : []),
    [miembro, encuentros],
  );
  const enMarcha = useMemo(
    () => encuentrosActuales.filter((e) => e.estado === "aceptado").map((e) => e.id),
    [encuentrosActuales],
  );

  const { permiso, serviciosActivos, pedir, abrirAjustes, appActiva } =
    usePermisoUbicacion(SOPORTADO && miembro && configActual.consentimiento);

  // Quien no vende no llena el mapa: su posición solo se publica mientras un vendedor debe
  // responderle, y solo ese vendedor la dibuja
  const { products } = useMarketplaceState();
  const misPublicaciones = useMemo(
    () => products.filter((p) => p.ownerId === uid && seEntregaEnCampus(p)),
    [products, uid],
  );
  // Se recuerda en el teléfono y viaja con la posición visible
  const [leidos, setLeidos] = useState<{ uid: string; eleccion: EleccionMapa } | null>(null);
  useEffect(() => {
    let vigente = true;
    AsyncStorage.getItem(claveEleccion(uid))
      .then((texto) => (texto ? (JSON.parse(texto) as EleccionMapa) : SIN_ELEGIR))
      .catch(() => SIN_ELEGIR)
      .then((eleccion) => {
        if (vigente) setLeidos({ uid, eleccion });
      });
    return () => {
      vigente = false;
    };
  }, [uid]);
  const eleccion = leidos?.uid === uid ? leidos.eleccion : null;
  const ocultos = useMemo(
    () => (eleccion ? ocultosSegun(misPublicaciones, eleccion) : null),
    [misPublicaciones, eleccion],
  );
  const vende = ocultos !== null && productosEnMapa(misPublicaciones, ocultos).length > 0;
  const esperaRespuesta = encuentrosActuales.some(
    (e) => e.estado === "pendiente" && e.compradorId === uid,
  );

  const concedido = permiso === "concedido";
  const visible = configActual.visible && concedido;
  const apareces = visible && (vende || esperaRespuesta || enMarcha.length > 0);
  const rastrear =
    SOPORTADO && miembro && appActiva && concedido && (visible || enMarcha.length > 0);
  const { posicion, senal } = useRastreo({
    uid,
    rastrear,
    visible: visible && appActiva && (vende || esperaRespuesta),
    ocultos: ocultos ?? misPublicaciones.map((p) => p.id),
    encuentros: appActiva ? enMarcha : [],
  });

  const mostrarme = useCallback(async (): Promise<ResultadoActivacion> => {
    const resultado = await pedir();
    if (resultado !== "concedido") return resultado;
    try {
      await activarVisibilidad(uid);
      recordarPregunta(false);
      return "ok";
    } catch (error) {
      console.warn("No se pudo activar el mapa.", describeFirestoreError(error));
      return "error";
    }
  }, [pedir, uid, recordarPregunta]);

  const ocultarme = useCallback(async (preguntar = false) => {
    try {
      await ocultarVisibilidad(uid);
      if (preguntar) recordarPregunta(true);
      return true;
    } catch (error) {
      console.warn("No se pudo ocultar tu ubicación.", describeFirestoreError(error));
      return false;
    }
  }, [uid, recordarPregunta]);

  const guardarOcultos = useCallback(
    (nuevos: string[]) => {
      const nueva = elegirMostrar(misPublicaciones, eleccion ?? SIN_ELEGIR, nuevos);
      setLeidos({ uid, eleccion: nueva });
      AsyncStorage.setItem(claveEleccion(uid), JSON.stringify(nueva)).catch((error) =>
        console.warn("No se pudo guardar qué mostrar en el mapa.", error),
      );
    },
    [uid, misPublicaciones, eleccion],
  );

  const estado = useMemo<EstadoMapa>(
    () => ({
      soportado: SOPORTADO,
      cargando: esMiembro === null || (miembro && (config === null || preguntarAlVolver === null)),
      esMiembro: miembro,
      config: configActual,
      preguntarAlVolver: preguntarAlVolver === true,
      permiso,
      serviciosActivos,
      apareces,
      posicion,
      senal,
      encuentros: encuentrosActuales,
      misPublicaciones,
      ocultos,
    }),
    [
      esMiembro,
      miembro,
      config,
      configActual,
      preguntarAlVolver,
      permiso,
      serviciosActivos,
      apareces,
      posicion,
      senal,
      encuentrosActuales,
      misPublicaciones,
      ocultos,
    ],
  );
  const acciones = useMemo<AccionesMapa>(
    () => ({ mostrarme, ocultarme, pedirPermiso: pedir, abrirAjustes, guardarOcultos }),
    [mostrarme, ocultarme, pedir, abrirAjustes, guardarOcultos],
  );

  return (
    <EstadoContext.Provider value={estado}>
      <AccionesContext.Provider value={acciones}>
        {children}
      </AccionesContext.Provider>
    </EstadoContext.Provider>
  );
}

export function useMapa(): EstadoMapa {
  return useRequiredContext(EstadoContext, "MapaProvider");
}

export function useMapaAcciones(): AccionesMapa {
  return useRequiredContext(AccionesContext, "MapaProvider");
}

/** El botón del mapa solo sale a los miembros UTSV, y solo donde el mapa existe */
export function useMapaDisponible(): boolean {
  const { esMiembro, soportado } = useMapa();
  return esMiembro && soportado;
}
