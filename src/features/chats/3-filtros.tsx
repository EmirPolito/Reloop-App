import { FiltrosPildoras } from "@/components/ui/FiltrosPildoras";

/** Píldoras de filtro de chats: las mismas que notificaciones y favoritos, iguales y a lo ancho de la tarjeta */
export function PildorasSegmentadas<T extends string>({
  opciones,
  activo,
  onCambiar,
}: {
  opciones: { id: T; texto: string }[];
  activo: T;
  onCambiar: (id: T) => void;
}) {
  return (
    <FiltrosPildoras
      opciones={opciones}
      activo={activo}
      onCambiar={onCambiar}
      iguales
    />
  );
}
