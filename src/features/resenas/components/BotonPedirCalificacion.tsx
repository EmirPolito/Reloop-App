import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { INTER } from "@/features/perfil/editar/editarTema";
import { Text } from "@/components/ui/Texto";

const AMARILLO = "#FFC21A";
const TINTA = "#1A1300";

/**
 * Al vendedor, en la conversación de una venta o comida con un pedido aceptado: un botón largo y
 * amarillo, anclado arriba del input, para pedirle a la otra persona que lo califique. Se apaga
 * cuando ya se pidió; cuando ya lo calificó, la conversación ya no lo muestra.
 */
export function BotonPedirCalificacion({
  solicitada,
  onPedir,
}: {
  solicitada: boolean;
  onPedir: () => Promise<void>;
}) {
  const [enviando, setEnviando] = useState(false);
  const texto = solicitada
    ? "Calificación pedida"
    : enviando
      ? "Pidiendo…"
      : "Pedir calificación";

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: solicitada || enviando }}
      disabled={solicitada || enviando}
      onPress={() => {
        setEnviando(true);
        onPedir().finally(() => setEnviando(false));
      }}
      scaleTo={0.97}
      style={[styles.boton, { opacity: solicitada ? 0.55 : 1 }]}
    >
      <Ionicons
        name={solicitada ? "checkmark-circle" : "star"}
        size={17}
        color={TINTA}
      />
      <Text style={[INTER.semibold, styles.texto]}>{texto}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  boton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: AMARILLO,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  texto: { color: TINTA, fontSize: 14.5 },
});
