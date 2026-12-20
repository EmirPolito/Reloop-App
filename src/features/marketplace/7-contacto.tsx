import { StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { AZUL_PEDIR, coloresPedido } from "@/features/pedidos/logica/colores";
import { INTER } from "@/features/perfil/editar/editarTema";

/**
 * Donaciones, intercambios y adopciones (en lugar de opciones y reseñas): "Chat" y "Pedir",
 * del mismo tamaño. Los dos abren el chat con quien publicó.
 */
export function ContactoDetalle({
  onChat,
  onPedir,
}: {
  onChat: () => void;
  onPedir: () => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <View style={styles.botones}>
      <PressableScale
        accessibilityRole="button"
        onPress={onChat}
        scaleTo={0.97}
        style={[styles.boton, { backgroundColor: c.neutro }]}
      >
        <Text style={[INTER.semibold, styles.texto, { color: c.texto }]}>
          Chat
        </Text>
      </PressableScale>
      <PressableScale
        accessibilityRole="button"
        onPress={onPedir}
        scaleTo={0.97}
        style={[styles.boton, styles.botonAzul]}
      >
        <Text style={[INTER.semibold, styles.texto, styles.textoAzul]}>
          Pedir
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  botones: { flexDirection: "row", gap: 12, marginTop: 4 },
  boton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  botonAzul: { backgroundColor: AZUL_PEDIR },
  texto: { fontSize: 15.5 },
  textoAzul: { color: "#FFFFFF" },
});
