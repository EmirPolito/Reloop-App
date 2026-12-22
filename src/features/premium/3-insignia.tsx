import { StyleSheet, View } from "react-native";

import { PremiumBadge } from "@/components/ui/InsigniaPremium";

/** La insignia grande. Va fuera de la animación de entrada para que su brillo no se congele. */
export function InsigniaPremiumGrande() {
  return (
    <View style={styles.icono}>
      <PremiumBadge size={140} />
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
