import type { DocumentData, DocumentSnapshot } from "firebase/firestore";

import type { Chat, ChatMessage, Product } from "@/features/marketplace/logica/tipos";
import { leerPedido } from "@/features/pedidos/logica/formatoPedido";
import { leerSolicitud } from "@/features/resenas/logica/formatoResena";
import { leerTarjetaCompartida } from "@/features/tarjetas/logica/formatoTarjeta";
import { toMillis } from "@/lib/valoresFirestore";

/** Un chat por pareja de personas: el id sale de sus uid ordenados. */
export function chatIdFor(a: string, b: string): string {
  return [a, b].sort().join("_");
}

export function introMessageFor(product: Pick<Product, "name">): string {
  return `Hola, me interesa "${product.name}".`;
}

/** Chat visto por `uid`: la otra persona, el último mensaje y si hay algo sin leer. */
export function mapChat(
  snapshot: DocumentSnapshot<DocumentData>,
  uid: string,
): Chat | null {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  const participants: unknown = data?.participants;
  if (!data || !Array.isArray(participants)) return null;
  const otherId = String(participants.find((id) => id !== uid) ?? uid);

  type Resumen = {
    text?: string;
    from?: string;
    time?: unknown;
    hasImages?: boolean;
  };
  const guardado = data.lastMessage as
    (Resumen & { previo?: Resumen }) | null | undefined;
  // Si yo pedí una calificación, en mi lista sigue el mensaje de antes (no veo la solicitud)
  const last =
    guardado?.previo && guardado.from === uid ? guardado.previo : guardado;
  const lastMessage = last
    ? {
        text: typeof last.text === "string" ? last.text : "",
        from: last.from === uid ? ("me" as const) : ("them" as const),
        time: toMillis(last.time),
        hasImages: Boolean(last.hasImages),
      }
    : null;
  const reads = data.reads as Record<string, unknown> | undefined;
  const readAt = toMillis(reads?.[uid]);
  const otherReadAt = toMillis(reads?.[otherId]);
  const deleted = data.borrados as Record<string, unknown> | undefined;
  const deletedAt = toMillis(deleted?.[uid]);
  const updatedAt = toMillis(data.actualizadoEn);
  const hidden = deletedAt > 0 && deletedAt >= updatedAt;

  return {
    id: snapshot.id,
    otherId,
    name: String(data.names?.[otherId] ?? "Usuario"),
    ...(typeof data.productId === "string"
      ? { productId: data.productId }
      : {}),
    lastMessage,
    unread:
      !hidden &&
      Boolean(
        lastMessage && lastMessage.from === "them" && lastMessage.time > readAt,
      ),
    readAt,
    otherReadAt,
    updatedAt,
    deletedAt,
    hidden,
  };
}

export function mapMessage(
  snapshot: DocumentSnapshot<DocumentData>,
  uid: string,
): ChatMessage {
  const data = snapshot.data({ serverTimestamps: "estimate" }) ?? {};
  const images = Array.isArray(data.images)
    ? data.images.filter((item): item is string => typeof item === "string")
    : [];
  const tarjeta = leerTarjetaCompartida(data.tarjeta);
  const pedido = leerPedido(data.pedido);
  const calificacion = leerSolicitud(data.calificacion);
  return {
    id: snapshot.id,
    from: data.from === uid ? "me" : "them",
    text: typeof data.text === "string" ? data.text : "",
    time: toMillis(data.creadoEn),
    ...(images.length > 0 ? { images } : {}),
    ...(tarjeta ? { tarjeta } : {}),
    ...(pedido ? { pedido } : {}),
    ...(calificacion ? { calificacion } : {}),
  };
}
