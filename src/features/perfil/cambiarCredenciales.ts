import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

/**
 * Firebase pide un inicio de sesión reciente para cambiar el correo o la contraseña: se
 * confirma con la contraseña actual. Si es incorrecta, no se cambia nada.
 */
async function confirmarContrasena(actual: string) {
  const user = auth.currentUser;
  if (!user?.email) throw new Error("No hay una sesión activa.");
  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, actual),
  );
  return user;
}

export async function cambiarContrasena(
  actual: string,
  nueva: string,
): Promise<void> {
  const user = await confirmarContrasena(actual);
  await updatePassword(user, nueva);
}

/**
 * Manda un enlace al correo nuevo: el correo de la cuenta cambia hasta que se abre (así no
 * se puede poner uno ajeno). Después Firebase cierra la sesión y se entra con el nuevo; el
 * correo guardado en `cuentas` se actualiza solo al volver a entrar.
 */
export async function cambiarCorreo(
  actual: string,
  nuevoCorreo: string,
): Promise<void> {
  const user = await confirmarContrasena(actual);
  await verifyBeforeUpdateEmail(user, nuevoCorreo.trim());
}
