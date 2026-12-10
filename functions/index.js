// Envío de push. La app solo guarda la notificación (las reglas comprueban que corresponda a un
// hecho real) y esta función la manda a los teléfonos de quien la recibe con el servicio de Expo.
// Así nadie lee los tokens de otra persona ni manda push directamente.
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { onDocumentWritten, onDocumentCreated } from "firebase-functions/v2/firestore";

import { debeEnviarPush, mensajesPush, tokensMuertos } from "./mensajePush.js";

initializeApp();
const db = getFirestore();

const EXPO_PUSH = "https://exp.host/--/api/v2/push/send";
/** Cuánto se guarda la marca de envío (con una política TTL sobre `expiraEn`) */
const VIDA_MARCA_MS = 7 * 24 * 60 * 60 * 1000;

const datos = (doc) => {
  if (!doc?.exists) return null;
  const d = doc.data();
  return { ...d, creadoEn: d.creadoEn?.toMillis() ?? 0 };
};

export const enviarPush = onDocumentWritten(
  { document: "usuarios/{uid}/notificaciones/{notifId}", retry: true },
  async (event) => {
    const antes = datos(event.data?.before);
    const despues = datos(event.data?.after);
    if (!debeEnviarPush(antes, despues)) return;

    const { uid, notifId } = event.params;
    // El mismo evento puede llegar más de una vez: la marca solo se puede crear una
    const marca = db.doc(`pushEnviados/${event.id}`);
    try {
      await marca.create({
        creadoEn: FieldValue.serverTimestamp(),
        expiraEn: Timestamp.fromMillis(Date.now() + VIDA_MARCA_MS),
      });
    } catch (error) {
      if (error.code === 6) return; // ya se envió
      throw error;
    }

    const dispositivos = await db.collection(`usuarios/${uid}/dispositivos`).get();
    const tokens = dispositivos.docs.map((doc) => doc.id);
    // Expo admite hasta 100 mensajes por petición; una persona no tiene tantos teléfonos
    if (tokens.length === 0) return;

    const respuesta = await fetch(EXPO_PUSH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mensajesPush(notifId, despues, tokens.slice(0, 100))),
    }).catch((error) => ({ ok: false, status: 503, error }));

    if (!respuesta.ok) {
      // Fallo pasajero: se suelta la marca para que el reintento vuelva a enviar
      if (respuesta.status === 429 || respuesta.status >= 500) {
        await marca.delete();
        throw new Error(`Expo respondió ${respuesta.status}`);
      }
      logger.error("Expo rechazó el envío", { status: respuesta.status });
      return;
    }
    const { data: tickets = [] } = await respuesta.json();
    await Promise.all(
      tokensMuertos(tokens, tickets).map((token) =>
        db.doc(`usuarios/${uid}/dispositivos/${token}`).delete(),
      ),
    );
  },
);

/** Un teléfono es de una sola cuenta: al registrarse se quita de las demás. */
export const dispositivoUnico = onDocumentCreated(
  "usuarios/{uid}/dispositivos/{token}",
  async (event) => {
    const { uid, token } = event.params;
    const iguales = await db.collectionGroup("dispositivos").where("token", "==", token).get();
    await Promise.all(
      iguales.docs.filter((doc) => doc.ref.parent.parent.id !== uid).map((doc) => doc.ref.delete()),
    );
  },
);
