import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { CloseXIcon } from "@/features/chats/components/IconosConversacion";
import type { TemaPremium } from "./estilos";

/** El botón de cerrar arriba a la derecha */
export function CerrarPremium({
  tema,
  onCerrar,
}: {
  tema: TemaPremium;
  onCerrar: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.barra, { marginTop: insets.top + 4 }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        onPress={onCerrar}
        scaleTo={0.92}
        style={[styles.botonCerrar, { backgroundColor: tema.cerrarFondo }]}
      >
        <CloseXIcon size={18} color={tema.cerrarIcono} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fila del botón de cerrar
  barra: {
    height: 40,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  botonCerrar: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
});
