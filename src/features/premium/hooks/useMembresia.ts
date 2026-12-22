import { useEffect, useMemo, useState } from "react";

import { crearSuscripcionCompartida } from "@/lib/suscripcionCompartida";
import { subscribeMembership } from "../logica/repositorioMembresia";
import { isMembershipActive, type Membership } from "../logica/reglasMembresia";

/** Los temporizadores de JS no admiten esperas mayores a ~24.8 días */
const ESPERA_MAXIMA_MS = 2 ** 31 - 1;
/** Margen para que el temporizador dispare ya pasado el vencimiento */
const MARGEN_MS = 100;

/**
 * Membresía de `uid` compartida por toda la app (una suscripción por persona, aunque
 * aparezca en muchas tarjetas) con la hora a la que llegó, para juzgar su vigencia sin
 * leer el reloj al dibujar.
 */
const useMembresiaDe = crearSuscripcionCompartida<{
  membership: Membership | null;
  recibidaEn: number;
}>("una membresía", (uid, alDato, alError) =>
  subscribeMembership(
    uid,
    (membership) => alDato({ membership, recibidaEn: Date.now() }),
    alError,
  ),
);

/** Varias membresías a la vez: hook propio (`.varias` dentro de un hook impedía optimizarlo) */
const useMembresiasDe = useMembresiaDe.varias;

/**
 * Quiénes de `uids` tienen Premium vigente, con las mismas suscripciones compartidas que
 * `useIsPremium`. Sirve para ordenar listas (los de Premium primero). Se reevalúa cuando la
 * lista o una membresía cambian.
 */
export function useDuenosPremium(uids: readonly string[]): ReadonlySet<string> {
  const membresias = useMembresiasDe(uids);
  return useMemo(() => {
    const premium = new Set<string>();
    membresias.forEach((leida, uid) => {
      // Se juzga con la hora a la que llegó (sin leer el reloj al dibujar), como useIsPremium
      if (leida && isMembershipActive(leida.membership, leida.recibidaEn)) {
        premium.add(uid);
      }
    });
    return premium;
  }, [membresias]);
}

/**
 * `true` mientras la membresía Premium de `uid` esté vigente. Se actualiza sola si un
 * administrador la concede o la revoca, y al llegar su vencimiento.
 */
export function useIsPremium(uid: string): boolean {
  const leida = useMembresiaDe(uid);
  const [ahora, setAhora] = useState(() => Date.now());

  const membership = leida?.membership ?? null;
  const activa = isMembershipActive(
    membership,
    Math.max(ahora, leida?.recibidaEn ?? 0),
  );

  // Al vencer, la insignia desaparece sin esperar a otro cambio
  useEffect(() => {
    if (!activa || !membership) return;
    const espera = Math.min(
      membership.expiresAt - Date.now() + MARGEN_MS,
      ESPERA_MAXIMA_MS,
    );
    const temporizador = setTimeout(
      () => setAhora(Date.now()),
      Math.max(espera, 0),
    );
    return () => clearTimeout(temporizador);
  }, [activa, membership]);

  return activa;
}

/** Cuándo vence el Premium de `uid` (ms) mientras está vigente; si no, `null` */
export function useVencimientoPremium(uid: string): number | null {
  const leida = useMembresiaDe(uid);
  const activa = useIsPremium(uid);
  return activa && leida?.membership ? leida.membership.expiresAt : null;
}

/** `true` cuando ya llegaron las membresías de todos los `uids` (para no mostrar algo a medias) */
export function useMembresiasListas(uids: readonly string[]): boolean {
  const membresias = useMembresiasDe(uids);
  return uids.every((uid) => membresias.get(uid) !== undefined);
}
