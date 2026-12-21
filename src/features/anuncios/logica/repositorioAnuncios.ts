import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type DocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { toMillis } from "@/lib/valoresFirestore";
import type { Anuncio } from "./reglasAnuncio";

const ANUNCIOS = "anuncios";

/** Lee un anuncio; `null` si le falta algo (no se muestra a medias) */
export function mapAnuncio(
  snapshot: DocumentSnapshot<DocumentData>,
): Anuncio | null {
  const d = snapshot.data();
  if (
    !d ||
    typeof d.ownerId !== "string" ||
    typeof d.titulo !== "string" ||
    typeof d.link !== "string" ||
    typeof d.imagenUrl !== "string"
  ) {
    return null;
  }
  return {
    id: snapshot.id,
    ownerId: d.ownerId,
    titulo: d.titulo,
    descripcion: typeof d.descripcion === "string" ? d.descripcion : "",
    link: d.link,
    imagenUrl: d.imagenUrl,
    creadoEn: toMillis(d.creadoEn),
  };
}

/** Todos los anuncios, del más reciente al más antiguo, en tiempo real */
export function subscribeAnuncios(
  onData: (anuncios: Anuncio[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, ANUNCIOS), orderBy("creadoEn", "desc")),
    (snapshot) =>
      onData(
        snapshot.docs
          .map(mapAnuncio)
          .filter((anuncio): anuncio is Anuncio => anuncio !== null),
      ),
    onError,
  );
}

/** Crea el anuncio (las reglas solo lo dejan a quien tiene Premium vigente) */
export async function crearAnuncio(
  datos: Omit<Anuncio, "id" | "creadoEn">,
): Promise<string> {
  const ref = doc(collection(db, ANUNCIOS));
  await setDoc(ref, { ...datos, creadoEn: serverTimestamp() });
  return ref.id;
}
