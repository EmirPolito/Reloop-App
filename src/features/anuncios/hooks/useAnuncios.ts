import { useEffect, useMemo, useState } from "react";

import {
  useDuenosPremium,
  useMembresiasListas,
} from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { anunciosRestantes, type Anuncio } from "../logica/reglasAnuncio";
import { subscribeAnuncios } from "../logica/repositorioAnuncios";

const SIN_ANUNCIOS: Anuncio[] = [];
/** Si alguna membresía no llega (falló su lectura), no se espera más que esto */
const ESPERA_MAXIMA_MS = 4000;

/**
 * Los anuncios que se ven en el inicio: solo los de quienes tienen Premium vigente (si se le
 * vence, sus anuncios dejan de salir), del más reciente al más antiguo. `null` mientras cargan.
 */
export function useAnuncios(): Anuncio[] | null {
  const { uid } = useSessionUser();
  const [todos, setTodos] = useState<Anuncio[] | null>(null);
  const [sinEsperar, setSinEsperar] = useState(false);
  useEffect(() => {
    const temporizador = setTimeout(
      () => setSinEsperar(true),
      ESPERA_MAXIMA_MS,
    );
    return () => clearTimeout(temporizador);
  }, []);

  useEffect(() => {
    if (!uid) return;
    return subscribeAnuncios(setTodos, (error) => {
      console.warn(
        "No se pudieron leer los anuncios.",
        describeFirestoreError(error),
      );
      setTodos(SIN_ANUNCIOS);
    });
  }, [uid]);

  const duenos = useMemo(
    () => [
      ...new Set((todos ?? SIN_ANUNCIOS).map((anuncio) => anuncio.ownerId)),
    ],
    [todos],
  );
  const premium = useDuenosPremium(duenos);
  const listas = useMembresiasListas(duenos);
  const visibles = useMemo(
    () =>
      (todos ?? SIN_ANUNCIOS).filter((anuncio) => premium.has(anuncio.ownerId)),
    [todos, premium],
  );
  // Cargando hasta que llegan los anuncios y se sabe quién de sus dueños tiene Premium
  return todos === null || (!listas && !sinEsperar) ? null : visibles;
}

/**
 * Cuántos anuncios le quedan a `uid` este mes (ver `anunciosRestantes`); `null` mientras se leen.
 * El mes se toma al abrir la pantalla: no lee el reloj al dibujar.
 */
export function useAnunciosRestantes(uid: string): number | null {
  const [propios, setPropios] = useState<Anuncio[] | null>(null);
  const [ahora] = useState(() => Date.now());

  useEffect(() => {
    if (!uid) return;
    return subscribeAnuncios(
      (todos) => setPropios(todos.filter((anuncio) => anuncio.ownerId === uid)),
      (error) => {
        console.warn(
          "No se pudieron contar los anuncios.",
          describeFirestoreError(error),
        );
      },
    );
  }, [uid]);

  return propios ? anunciosRestantes(propios, uid, ahora) : null;
}
