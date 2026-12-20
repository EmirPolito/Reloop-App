import { DeslizarConBoton } from "@/components/ui/DeslizarConBoton";
import type {
  EstadoPedido,
  Pedido,
} from "@/features/pedidos/logica/formatoPedido";
import { showErrorAlert } from "@/utils/alertas";
import { BurbujaMensaje } from "../components/BurbujaMensaje";
import type { ChatMessage } from "@/features/marketplace/logica/tipos";

/**
 * Las burbujas de la conversación. Mis burbujas se deslizan a la izquierda para eliminarlas
 * (solo para mí); las de la otra persona no se eliminan.
 */
export function MensajesConversacion({
  mensajes,
  contactId,
  contactName,
  abiertoEn,
  onEliminar,
  onOpenImages,
  onEnviarCalificacion,
  onResponderPedido,
}: {
  mensajes: ChatMessage[];
  contactId: string;
  contactName: string;
  /** Solo se animan los mensajes enviados después de esta hora */
  abiertoEn: number;
  onEliminar: (messageId: string) => Promise<void>;
  onOpenImages: (images: string[], initialIndex: number) => void;
  onEnviarCalificacion: (origen: { x: number; y: number }) => void;
  onResponderPedido: (
    messageId: string,
    pedido: Pedido,
    estado: EstadoPedido,
  ) => Promise<void>;
}) {
  return (
    <>
      {mensajes.map((message, index) => (
        <DeslizarConBoton
          key={message.id}
          disabled={message.from !== "me"}
          forma="burbuja"
          alineacion={message.from === "me" ? "flex-end" : "flex-start"}
          onDelete={async () => {
            try {
              await onEliminar(message.id);
            } catch (error) {
              showErrorAlert("No se pudo eliminar el mensaje", error);
              throw error;
            }
          }}
        >
          <BurbujaMensaje
            message={message}
            contactId={contactId}
            contactName={contactName}
            // El avatar sale en el primer mensaje de cada racha de la otra persona
            showAvatar={
              message.from === "them" && mensajes[index - 1]?.from !== "them"
            }
            isNew={message.time >= abiertoEn}
            onOpenImages={onOpenImages}
            onEnviarCalificacion={onEnviarCalificacion}
            onResponderPedido={onResponderPedido}
          />
        </DeslizarConBoton>
      ))}
    </>
  );
}
