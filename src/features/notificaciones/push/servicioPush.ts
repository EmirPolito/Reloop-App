import Constants, { ExecutionEnvironment } from "expo-constants";
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { Platform } from "react-native";

import { db } from "@/lib/firebase";

type Notifications = typeof import("expo-notifications");

/** En web no hay push, y Expo Go no lo admite: hace falta una compilación propia. */
const DISPONIBLE =
  Platform.OS !== "web" &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** Se carga solo donde funciona (en Expo Go el módulo se queja al importarse). */
const notificaciones: Notifications | null = DISPONIBLE
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("expo-notifications") as Notifications)
  : null;

/** Lo que tarda como mucho en darse de baja al cerrar sesión (sin red no se espera más) */
const ESPERA_BAJA_MS = 3000;

let tokenRegistrado: string | null = null;

// Con la app abierta ya sale el banner propio: la del sistema no se repite
notificaciones?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const dispositivo = (uid: string, token: string) =>
  doc(db, "usuarios", uid, "dispositivos", token);

/** Pide permiso (solo la primera vez) y apunta este teléfono para recibir push. */
export async function registrarDispositivo(uid: string): Promise<void> {
  if (!notificaciones) return;
  // En Android 13+ el permiso no se pide hasta que existe un canal
  if (Platform.OS === "android") {
    await notificaciones.setNotificationChannelAsync("default", {
      name: "ReLoop",
      importance: notificaciones.AndroidImportance.HIGH,
    });
  }
  let permiso = await notificaciones.getPermissionsAsync();
  if (!permiso.granted && permiso.canAskAgain) {
    permiso = await notificaciones.requestPermissionsAsync();
  }
  if (!permiso.granted) return;
  const { data: token } = await notificaciones.getExpoPushTokenAsync({
    projectId: Constants.expoConfig?.extra?.eas?.projectId,
  });
  await setDoc(dispositivo(uid, token), {
    token,
    plataforma: Platform.OS,
    actualizadoEn: serverTimestamp(),
  });
  tokenRegistrado = token;
}

/** Al cerrar sesión: este teléfono deja de recibir los avisos de esa cuenta. */
export async function quitarDispositivo(uid: string): Promise<void> {
  if (!tokenRegistrado) return;
  const baja = deleteDoc(dispositivo(uid, tokenRegistrado));
  tokenRegistrado = null;
  await Promise.race([
    baja,
    new Promise((resolve) => setTimeout(resolve, ESPERA_BAJA_MS)),
  ]);
}

/**
 * Llama a `alTocar` con los datos de la notificación que se toca, también la que abrió la app
 * estando cerrada. Devuelve la función para dejar de escuchar.
 */
export function escucharToquesPush(alTocar: (datos: unknown) => void) {
  if (!notificaciones) return () => {};
  const atendidas = new Set<string>();
  const atender = (
    respuesta: import("expo-notifications").NotificationResponse | null,
  ) => {
    if (!respuesta) return;
    const { identifier, content } = respuesta.notification.request;
    if (atendidas.has(identifier)) return;
    atendidas.add(identifier);
    notificaciones.clearLastNotificationResponseAsync().catch(() => {});
    alTocar(content.data);
  };
  const escucha =
    notificaciones.addNotificationResponseReceivedListener(atender);
  notificaciones
    .getLastNotificationResponseAsync()
    .then(atender)
    .catch(() => {});
  return () => escucha.remove();
}
