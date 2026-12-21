import { View } from "react-native";

import { BotonBarra, LADO_BOTON_BARRA } from "@/components/ui/BotonBarra";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";

/** Lado del botón de volver: el de todos los botones redondos del encabezado */
export const LADO_VOLVER = LADO_BOTON_BARRA;
/** La flecha, proporcional al botón */
const ICONO = 26;

/**
 * El botón de volver de todos los módulos: redondo de cristal con la flecha de Chats. Un solo
 * lugar para su tamaño y su icono.
 */
export function BotonVolver({
  onPress,
  color,
  etiqueta = "Volver",
  fondo,
}: {
  onPress: () => void;
  /** Color de la flecha */
  color: string;
  etiqueta?: string;
  /** Fondo sólido en lugar del cristal (ver `BotonBarra`) */
  fondo?: string;
}) {
  return (
    <BotonBarra etiqueta={etiqueta} onPress={onPress} fondo={fondo}>
      {/* Un poco a la izquierda, para verse centrada */}
      <View style={{ transform: [{ translateX: -1.5 }] }}>
        <BackArrowIcon size={ICONO} color={color} />
      </View>
    </BotonBarra>
  );
}
