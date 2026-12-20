import { useCallback, useEffect, useState } from "react";

import { useNotificar } from "@/features/notificaciones/hooks/useNotificar";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { showErrorAlert } from "@/utils/alertas";
import { follow, subscribeFollowers, unfollow } from "../logica/repositorioSeguidores";

interface Loaded {
  userId: string;
  followerIds: string[];
}

/**
 * Seguidores de una persona en tiempo real y si la sesión actual la sigue.
 * `toggleFollow` sigue o deja de seguir; el cambio se ve al instante por la suscripción.
 */
export function useSeguidores(userId: string) {
  const { uid } = useSessionUser();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [pending, setPending] = useState(false);
  const notify = useNotificar();

  useEffect(
    () =>
      subscribeFollowers(
        userId,
        (followerIds) => setLoaded({ userId, followerIds }),
        (error) =>
          console.warn(
            "No se pudieron leer los seguidores.",
            describeFirestoreError(error),
          ),
      ),
    [userId],
  );

  // Si la persona cambia, lo guardado es de la anterior y se ignora
  const followerIds = loaded?.userId === userId ? loaded.followerIds : [];
  const isFollowing = followerIds.includes(uid);

  const toggleFollow = useCallback(async () => {
    if (pending || userId === uid) return;
    setPending(true);
    try {
      if (isFollowing) {
        await unfollow(userId, uid);
      } else {
        await follow(userId, uid);
        notify(userId, { type: "seguidor" });
      }
    } catch (error) {
      showErrorAlert(
        isFollowing ? "No se pudo dejar de seguir" : "No se pudo seguir",
        error,
      );
    } finally {
      setPending(false);
    }
  }, [pending, userId, uid, isFollowing, notify]);

  return {
    followerIds,
    followersCount: followerIds.length,
    isFollowing,
    pending,
    toggleFollow,
  };
}
