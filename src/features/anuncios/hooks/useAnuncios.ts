import { useEffect, useMemo, useState } from "react";

import { useDuenosPremium } from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import type { Anuncio } from "../logica/reglasAnuncio";
import { subscribeAnuncios } from "../logica/repositorioAnuncios";

const SIN_ANUNCIOS: Anuncio[] = [];

/**
 * Los anuncios que se ven en el inicio: solo los de quienes tienen Premium vigente (si se le
 * vence, sus anuncios dejan de salir), del más reciente al más antiguo.
 */
export function useAnuncios(): Anuncio[] {
  const { uid } = useSessionUser();
  const [todos, setTodos] = useState<Anuncio[]>(SIN_ANUNCIOS);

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
    () => [...new Set(todos.map((anuncio) => anuncio.ownerId))],
    [todos],
  );
  const premium = useDuenosPremium(duenos);
  return useMemo(
    () => todos.filter((anuncio) => premium.has(anuncio.ownerId)),
    [todos, premium],
  );
}
