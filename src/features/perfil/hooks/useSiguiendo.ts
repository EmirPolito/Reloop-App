import { useEffect, useState } from "react";

import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { subscribeFollowing } from "../logica/repositorioSeguidores";

/**
 * A quiénes sigue `userId` (sin él, la sesión actual), en tiempo real y con el seguido más
 * reciente primero.
 */
export function useSiguiendo(userId?: string): string[] {
  const session = useSessionUser();
  const uid = userId ?? session.uid;
  const [ids, setIds] = useState<string[]>([]);

  useEffect(
    () =>
      subscribeFollowing(uid, setIds, (error) =>
        console.warn(
          "No se pudo leer a quién se sigue.",
          describeFirestoreError(error),
        ),
      ),
    [uid],
  );

  return ids;
}
