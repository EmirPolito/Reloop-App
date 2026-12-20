import { StyleSheet, View } from "react-native";

import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import type { TemaPremium } from "./estilos";

/** La insignia grande. Va fuera de la animación de entrada para que su brillo no se congele. */
export function InsigniaPremiumGrande({ tema }: { tema: TemaPremium }) {
  return (
    <View style={styles.icono}>
      <PremiumBadge size={140} color={tema.insignia} />
    </View>
  );
}

const styles = StyleSheet.create({
  icono: {
    marginTop: 0,
    height: 140,
    justifyContent: "center",
    alignItems: "center",
  },
});
