import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { commitInChunks } from "@/lib/lotesFirestore";

/** Subcolecciones privadas del perfil que su dueña puede borrar */
const SUBCOLECCIONES = [
  "favoritos",
  "favoritosVendedores",
  "notificaciones",
  "dispositivos",
  "tarjetas",
  "mapa",
] as const;

/**
 * Elimina la cuenta con sesión y lo que es suyo: sus publicaciones, sus favoritos,
 * notificaciones y tarjetas, a quién sigue, su perfil, su username y su correo guardado.
 * Primero confirma la contraseña (Firebase pide un inicio de sesión reciente para borrar
 * la cuenta); si es incorrecta no se borra nada. Los chats y las fotos ya subidas se quedan.
 */
export async function eliminarCuenta(contrasena: string): Promise<void> {
  const user = auth.currentUser;
  if (!user?.email) throw new Error("No hay una sesión activa.");
  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, contrasena),
  );
  const uid = user.uid;

  // Publicaciones
  const publicaciones = await getDocs(
    query(collection(db, "productos"), where("ownerId", "==", uid)),
  );
  await commitInChunks(publicaciones.docs, (batch, item) =>
    batch.delete(item.ref),
  );

  // Subcolecciones privadas del perfil
  for (const nombre of SUBCOLECCIONES) {
    const docs = await getDocs(collection(db, "usuarios", uid, nombre));
    await commitInChunks(docs.docs, (batch, item) => batch.delete(item.ref));
  }

  // Mapa del campus: su posición visible y los encuentros en los que participa (con la
  // posición que compartió en cada uno)
  await deleteDoc(doc(db, "ubicaciones", uid));
  const encuentros = await getDocs(
    query(collection(db, "encuentros"), where("participantes", "array-contains", uid)),
  );
  for (const encuentro of encuentros.docs) {
    await deleteDoc(doc(db, "encuentros", encuentro.id, "posiciones", uid));
  }
  await commitInChunks(encuentros.docs, (batch, item) => batch.delete(item.ref));

  // A quién sigue, y su lugar en los seguidores de esas personas
  const siguiendo = await getDocs(collection(db, "usuarios", uid, "siguiendo"));
  await commitInChunks(siguiendo.docs, (batch, item) =>
    batch.delete(doc(db, "usuarios", item.id, "seguidores", uid)),
  );
  await commitInChunks(siguiendo.docs, (batch, item) => batch.delete(item.ref));

  // El perfil, su username y su correo, juntos: las reglas solo liberan el username
  // si el perfil deja de tenerlo en la misma operación
  const perfil = await getDoc(doc(db, "usuarios", uid));
  const username = perfil.data()?.usernameNormalized as string | undefined;
  const lote = writeBatch(db);
  lote.delete(doc(db, "usuarios", uid));
  lote.delete(doc(db, "cuentas", uid));
  if (username) lote.delete(doc(db, "usernames", username));
  await lote.commit();

  await deleteUser(user);
}
