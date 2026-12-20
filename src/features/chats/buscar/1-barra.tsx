import { StyleSheet, View } from "react-native";

import { BotonBarra } from "@/components/ui/BotonBarra";
import { Text } from "@/components/ui/Texto";
import { BackArrowIcon } from "../components/IconosConversacion";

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
      <BotonBarra etiqueta="Volver" onPress={onVolver}>
        <View style={{ transform: [{ translateX: -1.5 }] }}>
          <BackArrowIcon size={28} color={texto} />
        </View>
      </BotonBarra>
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
