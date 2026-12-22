import { StyleSheet } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { CloseXIcon } from "@/features/chats/components/IconosConversacion";
import { ALTO_CABECERA } from "@/features/home/1-cabecera";
import { ALTO_OLA } from "@/features/home/components/OlaHoja";

const LADO = 42;
/** Lo que sube sobre el centro del azul */
const SUBE = 5;

/** El botón de cerrar arriba a la izquierda, sobre el azul del header (igual en claro y oscuro) */
export function CerrarPremium({
  arriba,
  onCerrar,
}: {
  /** Alto de la barra de estado */
  arriba: number;
  onCerrar: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Cerrar"
      onPress={onCerrar}
      scaleTo={0.92}
      hitSlop={6}
      style={[
        styles.botonCerrar,
        // En el azul, entre la barra de estado y las olas, un poco arriba del centro
        { top: arriba + (ALTO_CABECERA - ALTO_OLA - LADO) / 2 - SUBE },
      ]}
    >
      <CloseXIcon size={20} color="#FFFFFF" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  botonCerrar: {
    position: "absolute",
    left: 16,
    width: LADO,
    height: LADO,
    borderRadius: LADO / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
});
