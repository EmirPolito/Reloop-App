import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";

import { estaEnCampus } from "../logica/campus";
import type { Coordenada } from "../logica/geometria";
import {
  borrarUbicacion,
  publicarUbicacion,
} from "../logica/repositorioMapa";
import {
  borrarPosicionEncuentro,
  publicarPosicionEncuentro,
} from "../logica/repositorioEncuentros";
import {
  CRITERIO_ENCUENTRO,
  CRITERIO_VISIBLE,
  debePublicar,
  PRECISION_MAXIMA_M,
  type CriterioPublicacion,
} from "../logica/reglasMapa";

/** Última posición propia que dio el GPS */
export interface PosicionPropia {
  coordenada: Coordenada;
  /** Incertidumbre en metros */
  precision: number;
  /** ms */
  tomadaEn: number;
}

export type SenalGps = "apagado" | "buscando" | "buena" | "debil" | "error";

interface Publicada {
  coordenada: Coordenada;
  momento: number;
}

/**
 * Sigue la posición del teléfono mientras haga falta (visible en el mapa y/o con un encuentro
 * aceptado) y la publica sin pasarse: un solo seguimiento para ambas cosas, con más precisión
 * durante un encuentro. Publicar es independiente: la posición visible va a `ubicaciones/{uid}`
 * (solo dentro del campus) y la del encuentro a `encuentros/{id}/posiciones/{uid}`; al dejar de
 * hacer falta cada una se borra. Nada se guarda como historial: es siempre un solo documento.
 */
export function useRastreo({
  uid,
  rastrear,
  visible,
  ocultos,
  encuentros,
}: {
  uid: string;
  /** Hay motivo para leer el GPS (permiso concedido, app abierta y visible o en encuentro) */
  rastrear: boolean;
  /** Publicar la posición para todo el campus */
  visible: boolean;
  /** Lo que no quiere mostrar en el mapa: va junto a su posición visible */
  ocultos: readonly string[];
  /** Los encuentros aceptados a los que enviar la posición */
  encuentros: readonly string[];
}) {
  const [posicion, setPosicion] = useState<PosicionPropia | null>(null);
  const [senal, setSenal] = useState<SenalGps>("buscando");
  // Lo último dicho al servidor, por destino, para limitar escrituras y saber qué borrar
  const publicadaVisible = useRef<Publicada | null>(null);
  const publicadaEncuentros = useRef(new Map<string, Publicada>());
  const ultima = useRef<PosicionPropia | null>(null);
  const enviarActual = useRef<((lectura: PosicionPropia) => void) | null>(null);
  // Lo que está activo ahora, para que el seguimiento y el latido lean lo vigente
  const ajustes = useRef({ visible, ocultos, encuentros });
  useEffect(() => {
    ajustes.current = { visible, ocultos, encuentros };
  });

  const enEncuentro = encuentros.length > 0;

  useEffect(() => {
    ultima.current = null;
    if (!rastrear) return;
    let vigente = true;
    let suscripcion: Location.LocationSubscription | null = null;

    const publicarEn = (
      previa: Publicada | null,
      criterio: CriterioPublicacion,
      lectura: PosicionPropia,
      escribir: (publicada: Publicada) => Promise<void>,
    ) => {
      const ahora = Date.now();
      if (!debePublicar(previa, lectura.coordenada, ahora, criterio)) {
        return;
      }
      escribir({ coordenada: lectura.coordenada, momento: ahora }).catch((error) =>
        console.warn("No se pudo publicar la ubicación.", error),
      );
    };

    const enviar = (lectura: PosicionPropia) => {
      // Una lectura imprecisa o fuera del campus no se publica: sería una distancia falsa
      if (lectura.precision > PRECISION_MAXIMA_M) return;
      const { visible: seVe, encuentros: ids } = ajustes.current;
      const dentro = estaEnCampus(lectura.coordenada);
      if (seVe) {
        if (dentro) {
          publicarEn(publicadaVisible.current, CRITERIO_VISIBLE, lectura, (publicada) => {
            publicadaVisible.current = publicada;
            return publicarUbicacion(uid, lectura.coordenada, lectura.precision, ajustes.current.ocultos);
          });
        } else if (publicadaVisible.current) {
          // Salió del campus: desaparece del mapa
          publicadaVisible.current = null;
          borrarUbicacion(uid).catch(() => {});
        }
      }
      for (const id of dentro ? ids : []) {
        const previa = publicadaEncuentros.current.get(id) ?? null;
        publicarEn(previa, CRITERIO_ENCUENTRO, lectura, (publicada) => {
          publicadaEncuentros.current.set(id, publicada);
          return publicarPosicionEncuentro(id, uid, lectura.coordenada, lectura.precision);
        });
      }
    };

    enviarActual.current = enviar;

    Location.watchPositionAsync(
      enEncuentro
        ? {
            accuracy: Location.Accuracy.High,
            distanceInterval: 4,
            timeInterval: 3000,
          }
        : {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 10,
            timeInterval: 8000,
          },
      (lectura) => {
        const nueva: PosicionPropia = {
          coordenada: {
            latitude: lectura.coords.latitude,
            longitude: lectura.coords.longitude,
          },
          precision: lectura.coords.accuracy ?? PRECISION_MAXIMA_M,
          tomadaEn: lectura.timestamp,
        };
        ultima.current = nueva;
        setPosicion(nueva);
        setSenal(nueva.precision <= PRECISION_MAXIMA_M ? "buena" : "debil");
        enviar(nueva);
      },
    )
      .then((sub) => {
        if (vigente) suscripcion = sub;
        else sub.remove();
      })
      .catch((error) => {
        console.warn("No se pudo seguir la ubicación.", error);
        if (vigente) setSenal("error");
      });

    // Si la persona no se mueve el GPS no avisa: se renueva sola para que no caduque
    const latido = setInterval(() => {
      if (ultima.current) enviar(ultima.current);
    }, 15_000);

    return () => {
      vigente = false;
      enviarActual.current = null;
      suscripcion?.remove();
      clearInterval(latido);
      // La siguiente vez empieza de cero, sin enseñar una posición vieja
      setPosicion(null);
      setSenal("buscando");
    };
  }, [rastrear, enEncuentro, uid]);

  // Al dejar de ser visible (o de rastrear) se retira la posición publicada
  useEffect(() => {
    if (!visible) return;
    const publicada = publicadaVisible;
    return () => {
      publicada.current = null;
      borrarUbicacion(uid).catch(() => {});
    };
  }, [visible, rastrear, uid]);

  // Al cambiar lo que muestra, se publica enseguida
  const claveOcultos = ocultos.join("|");
  useEffect(() => {
    publicadaVisible.current = null;
    if (ultima.current) enviarActual.current?.(ultima.current);
  }, [claveOcultos]);

  // Al terminar un encuentro se retira la posición que se compartía en él
  const claveEncuentros = encuentros.join("|");
  useEffect(() => {
    const publicadas = publicadaEncuentros.current;
    const vigentes = claveEncuentros.split("|");
    for (const id of [...publicadas.keys()]) {
      if (vigentes.includes(id)) continue;
      publicadas.delete(id);
      borrarPosicionEncuentro(id, uid).catch(() => {});
    }
    // Uno recién aceptado la recibe enseguida, sin esperar al siguiente latido
    if (claveEncuentros && ultima.current) enviarActual.current?.(ultima.current);
  }, [claveEncuentros, uid]);

  // Y al dejar de rastrear, de todos
  useEffect(() => {
    const publicadas = publicadaEncuentros.current;
    return () => {
      for (const id of publicadas.keys()) borrarPosicionEncuentro(id, uid).catch(() => {});
      publicadas.clear();
    };
  }, [rastrear, uid]);

  return rastrear
    ? { posicion, senal }
    : { posicion: null, senal: "apagado" as const };
}
