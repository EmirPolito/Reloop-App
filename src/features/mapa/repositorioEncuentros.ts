import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { Coordenada } from "./geometria";
import { documentoPosicion } from "./repositorioMapa";
import { mapEncuentro, mapUbicacion, redondearCoordenada } from "./reglasMapa";
import type {
  Encuentro,
  EstadoEncuentro,
  NuevoEncuentro,
  UbicacionVisible,
} from "./tiposMapa";

type AlError = (error: unknown) => void;

const ENCUENTROS = "encuentros";

/** Los encuentros en los que participa `uid` (como comprador o vendedor), en tiempo real */
export function subscribeEncuentros(
  uid: string,
  alDato: (encuentros: Encuentro[]) => void,
  alError: AlError,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, ENCUENTROS), where("participantes", "array-contains", uid)),
    (snapshot) =>
      alDato(
        snapshot.docs
          .map((item) =>
            mapEncuentro(item.id, item.data({ serverTimestamps: "estimate" })),
          )
          .filter((item): item is Encuentro => item !== null),
      ),
    alError,
  );
}

/** El comprador pide verse: queda pendiente hasta que el vendedor responda. Devuelve su id */
export async function pedirEncuentro(
  compradorId: string,
  nuevo: NuevoEncuentro,
): Promise<string> {
  const ahora = serverTimestamp();
  const referencia = await addDoc(collection(db, ENCUENTROS), {
    compradorId,
    vendedorId: nuevo.vendedorId,
    participantes: [compradorId, nuevo.vendedorId],
    productId: nuevo.productId,
    productName: nuevo.productName.slice(0, 60),
    punto: {
      lat: redondearCoordenada(nuevo.punto.latitude),
      lng: redondearCoordenada(nuevo.punto.longitude),
    },
    estado: "pendiente",
    creadoEn: ahora,
    actualizadoEn: ahora,
  });
  return referencia.id;
}

/** Acepta, rechaza, cancela o termina (las reglas validan quién puede cada cosa) */
export function cambiarEstadoEncuentro(
  id: string,
  estado: EstadoEncuentro,
): Promise<void> {
  return updateDoc(doc(db, ENCUENTROS, id), {
    estado,
    actualizadoEn: serverTimestamp(),
  });
}

export function borrarEncuentro(id: string): Promise<void> {
  return deleteDoc(doc(db, ENCUENTROS, id));
}

function posicionesDe(encuentroId: string) {
  return collection(db, ENCUENTROS, encuentroId, "posiciones");
}

/** Posición de los participantes mientras el encuentro está aceptado */
export function subscribePosicionesEncuentro(
  encuentroId: string,
  alDato: (posiciones: UbicacionVisible[]) => void,
  alError: AlError,
): Unsubscribe {
  return onSnapshot(
    posicionesDe(encuentroId),
    (snapshot) =>
      alDato(
        snapshot.docs
          .map((item) => mapUbicacion(item.id, item.data()))
          .filter((item): item is UbicacionVisible => item !== null),
      ),
    alError,
  );
}

export function publicarPosicionEncuentro(
  encuentroId: string,
  uid: string,
  coordenada: Coordenada,
  precision: number,
): Promise<void> {
  return setDoc(
    doc(posicionesDe(encuentroId), uid),
    documentoPosicion(coordenada, precision),
  );
}

export function borrarPosicionEncuentro(
  encuentroId: string,
  uid: string,
): Promise<void> {
  return deleteDoc(doc(posicionesDe(encuentroId), uid));
}
