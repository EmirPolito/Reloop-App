import { useEffect, useMemo, useState } from "react";

import {
  useDuenosPremium,
  useMembresiasListas,
} from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import {
  anuncioVigente,
  anunciosRestantes,
  proximoVencimientoAnuncio,
  type Anuncio,
} from "../logica/reglasAnuncio";
import { subscribeAnuncios } from "../logica/repositorioAnuncios";

const SIN_ANUNCIOS: Anuncio[] = [];
/** Si alguna membresía no llega (falló su lectura), no se espera más que esto */
const ESPERA_MAXIMA_MS = 4000;
/** Margen para que el anuncio ya haya vencido cuando se vuelve a revisar */
const MARGEN_VENCIMIENTO_MS = 50;

/**
 * Los anuncios que se ven en el inicio: solo los de quienes tienen Premium vigente (si se le
 * vence, sus anuncios dejan de salir) y de menos de 48 horas, del más reciente al más antiguo.
 * `null` mientras cargan.
 */
export function useAnuncios(): Anuncio[] | null {
  const { uid } = useSessionUser();
  const [todos, setTodos] = useState<Anuncio[] | null>(null);
  const [sinEsperar, setSinEsperar] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());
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

  // Con la pantalla abierta, el anuncio se quita justo al cumplir sus 48 horas
  useEffect(() => {
    const vence = proximoVencimientoAnuncio(todos ?? SIN_ANUNCIOS, ahora);
    if (vence === null) return;
    const temporizador = setTimeout(
      () => setAhora(Date.now()),
      Math.max(vence - Date.now(), 0) + MARGEN_VENCIMIENTO_MS,
    );
    return () => clearTimeout(temporizador);
  }, [todos, ahora]);

  const vigentes = useMemo(
    () =>
      (todos ?? SIN_ANUNCIOS).filter((anuncio) =>
        anuncioVigente(anuncio, ahora),
      ),
    [todos, ahora],
  );
  const duenos = useMemo(
    () => [...new Set(vigentes.map((anuncio) => anuncio.ownerId))],
    [vigentes],
  );
  const premium = useDuenosPremium(duenos);
  const listas = useMembresiasListas(duenos);
  const visibles = useMemo(
    () => vigentes.filter((anuncio) => premium.has(anuncio.ownerId)),
    [vigentes, premium],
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
