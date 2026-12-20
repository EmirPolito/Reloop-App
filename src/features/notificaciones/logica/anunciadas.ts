import AsyncStorage from "@react-native-async-storage/async-storage";

/** Con la campana llena (50) sobra margen */
const MAXIMO = 100;

const claveDe = (uid: string) => `reloop:avisos-anunciados:${uid}`;

/** Los anuncios que esta persona ya vio en este teléfono (vacío si no se pueden leer). */
export async function leerAnunciadas(uid: string): Promise<string[]> {
  try {
    const guardado = await AsyncStorage.getItem(claveDe(uid));
    const lista: unknown = guardado ? JSON.parse(guardado) : [];
    return Array.isArray(lista)
      ? lista.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function guardarAnunciadas(uid: string, claves: string[]): void {
  AsyncStorage.setItem(
    claveDe(uid),
    JSON.stringify(claves.slice(-MAXIMO)),
  ).catch(() => {});
}
