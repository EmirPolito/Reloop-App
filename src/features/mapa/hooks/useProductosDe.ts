import { useEffect, useState } from "react";

import { subscribeUserProducts } from "@/features/marketplace/productRepository";
import type { Product } from "@/features/marketplace/types";
import { useSessionUser } from "@/features/session/SessionUserProvider";
import { describeFirestoreError } from "@/lib/firestoreValues";

/** Las publicaciones de una persona en tiempo real; `null` mientras llegan */
export function useProductosDe(ownerId: string | null): Product[] | null {
  const { uid } = useSessionUser();
  const [leidos, setLeidos] = useState<{ ownerId: string; productos: Product[] } | null>(null);

  useEffect(() => {
    if (!ownerId) return;
    return subscribeUserProducts(
      ownerId,
      uid,
      (productos) => setLeidos({ ownerId, productos }),
      (error) => {
        console.warn("No se pudieron leer las publicaciones.", describeFirestoreError(error));
        setLeidos({ ownerId, productos: [] });
      },
    );
  }, [ownerId, uid]);

  return ownerId && leidos?.ownerId === ownerId ? leidos.productos : null;
}
