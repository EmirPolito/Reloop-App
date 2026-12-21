import { StyleSheet, View } from "react-native";

import { BotonVolver } from "@/components/ui/BotonVolver";
import { Text } from "@/components/ui/Texto";

/** Volver y el título "Buscar" al centro */
export function BarraBuscar({
  texto,
  onVolver,
}: {
  texto: string;
  onVolver: () => void;
}) {
  return (
    <View style={styles.barra}>
      <BotonVolver onPress={onVolver} color={texto} />
      <Text
        accessibilityRole="header"
        pointerEvents="none"
        style={[styles.titulo, { color: texto }]}
      >
        Buscar
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  titulo: {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
  },
});
