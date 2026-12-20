// Decide si una notificación guardada se manda como push y con qué texto. Sin Firebase, para
// poder probarlo (`npm run test:domain`). El texto debe coincidir con lo que muestra la app
// (src/features/notificaciones/logica/reglasNotificaciones.ts).

/** Un mismo aviso (que no sea un mensaje) no vuelve a sonar antes de esto. */
export const SILENCIO_MS = 60 * 60 * 1000;

const producto = (n) => (n.productName ? `"${n.productName}"` : "tu publicación");

const TEXTOS = {
  seguidor: () => "empezó a seguirte",
  comentario: (n) => (n.texto ? `comentó en ${producto(n)}: ${n.texto}` : `comentó en ${producto(n)}`),
  mensaje: (n) => n.texto || "te envió un mensaje",
  resena: (n) => `calificó ${producto(n)}`,
  encuentro: (n) => `quiere comprarte ${producto(n)} y te propone verse en el campus`,
  encuentroAceptado: (n) => `aceptó verse contigo por ${producto(n)}`,
  encuentroRechazado: (n) => `no puede verse contigo por ${producto(n)}`,
  encuentroCancelado: (n) => `canceló el encuentro por ${producto(n)}`,
};

/**
 * `antes` y `despues` son los datos del documento (con `creadoEn` en milisegundos) o `null`.
 * No se manda al borrar ni al marcar como leída, tampoco los favoritos (la app no los muestra)
 * ni lo que se repite en poco tiempo (seguir, dejar de seguir y volver a seguir).
 */
export function debeEnviarPush(antes, despues) {
  if (!despues || despues.leida || !TEXTOS[despues.tipo]) return false;
  if (!antes) return true;
  if (antes.creadoEn === despues.creadoEn) return false;
  return despues.tipo === "mensaje" || despues.creadoEn - antes.creadoEn >= SILENCIO_MS;
}

/** Un mensaje de Expo por teléfono. `data` es lo que la app usa para abrir la pantalla. */
export function mensajesPush(id, aviso, tokens) {
  return tokens.map((to) => ({
    to,
    title: aviso.actorNombre,
    body: TEXTOS[aviso.tipo](aviso),
    sound: "default",
    channelId: "default",
    data: {
      id,
      tipo: aviso.tipo,
      actorId: aviso.actorId,
      ...(aviso.productId ? { productId: aviso.productId } : {}),
      ...(aviso.chatId ? { chatId: aviso.chatId } : {}),
    },
  }));
}

/** Tokens que Expo dio por muertos (la respuesta viene en el mismo orden que los mensajes). */
export function tokensMuertos(tokens, tickets) {
  return tokens.filter((_, i) => tickets[i]?.details?.error === "DeviceNotRegistered");
}
