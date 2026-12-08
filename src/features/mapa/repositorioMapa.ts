import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { Coordenada } from "./geometria";
import {
  mapConfigMapa,
  mapUbicacion,
  redondearCoordenada,
  VIGENCIA_UBICACION_MS,
} from "./reglasMapa";
import type { ConfigMapa, UbicacionVisible } from "./tiposMapa";

type AlError = (error: unknown) => void;

function configRef(uid: string) {
  return doc(db, "usuarios", uid, "mapa", "config");
}

/** ¿Está esta persona en la lista de miembros del mapa? (la administra el equipo en la consola) */
export function subscribeMiembroUtsv(
  uid: string,
  alDato: (esMiembro: boolean) => void,
  alError: AlError,
): Unsubscribe {
  return onSnapshot(
    doc(db, "miembrosUtsv", uid),
    (snapshot) => alDato(snapshot.exists()),
    alError,
  );
}

/** Lo que la persona decidió sobre el mapa (privado); nada activado si no hay documento */
export function subscribeConfigMapa(
  uid: string,
  alDato: (config: ConfigMapa) => void,
  alError: AlError,
): Unsubscribe {
  return onSnapshot(
    configRef(uid),
    (snapshot) => alDato(mapConfigMapa(snapshot.data())),
    alError,
  );
}

/** Acepta aparecer en el mapa (o se vuelve a hacer visible): guarda el consentimiento */
export function activarVisibilidad(uid: string): Promise<void> {
  return setDoc(configRef(uid), {
    consentimiento: true,
    visible: true,
    actualizadoEn: serverTimestamp(),
  });
}

/**
 * Deja de ser visible: en una sola operación borra su posición publicada y lo marca oculto,
 * así nunca queda una posición guardada de alguien que ya no quiere aparecer.
 */
export function ocultarVisibilidad(uid: string): Promise<void> {
  const lote = writeBatch(db);
  lote.delete(doc(db, "ubicaciones", uid));
  lote.set(configRef(uid), {
    consentimiento: true,
    visible: false,
    actualizadoEn: serverTimestamp(),
  });
  return lote.commit();
}

/** Cuerpo de una posición temporal: una sola, sin historial, con hora de caducidad */
export function documentoPosicion(coordenada: Coordenada, precision: number) {
  return {
    lat: redondearCoordenada(coordenada.latitude),
    lng: redondearCoordenada(coordenada.longitude),
    precision: Math.max(0, Math.min(Math.round(precision), 5000)),
    actualizadaEn: serverTimestamp(),
    expiraEn: Timestamp.fromMillis(Date.now() + VIGENCIA_UBICACION_MS),
  };
}

/** Lo que admiten las reglas */
const MAX_OCULTOS = 100;

/** Publica (o renueva) la posición visible de la persona y lo que no quiere mostrar */
export function publicarUbicacion(
  uid: string,
  coordenada: Coordenada,
  precision: number,
  ocultos: readonly string[],
): Promise<void> {
  return setDoc(doc(db, "ubicaciones", uid), {
    ...documentoPosicion(coordenada, precision),
    ...(ocultos.length > 0 ? { ocultos: ocultos.slice(0, MAX_OCULTOS) } : {}),
  });
}

export function borrarUbicacion(uid: string): Promise<void> {
  return deleteDoc(doc(db, "ubicaciones", uid));
}

/** Las personas visibles ahora en el campus, en tiempo real */
export function subscribeUbicaciones(
  alDato: (ubicaciones: UbicacionVisible[]) => void,
  alError: AlError,
): Unsubscribe {
  return onSnapshot(
    collection(db, "ubicaciones"),
    (snapshot) =>
      alDato(
        snapshot.docs
          .map((item) => mapUbicacion(item.id, item.data()))
          .filter((item): item is UbicacionVisible => item !== null),
      ),
    alError,
  );
}
