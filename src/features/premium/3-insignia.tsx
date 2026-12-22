import { StyleSheet, View } from "react-native";

import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { usePantallaCompacta } from "./estilos";

const LADO = 140;
/** En pantallas bajas, más chica: así caben los beneficios sin scroll */
const LADO_COMPACTA = 84;

/** La insignia grande. Va fuera de la animación de entrada para que su brillo no se congele. */
export function InsigniaPremiumGrande() {
  const lado = usePantallaCompacta() ? LADO_COMPACTA : LADO;
  return (
    <View style={[styles.icono, { height: lado }]}>
      <PremiumBadge size={lado} />
    </View>
  );
}

const styles = StyleSheet.create({
  icono: {
    marginTop: 0,
    // Su azul, un poco menos fuerte, como el resto de la pantalla
    opacity: 0.9,
    justifyContent: "center",
    alignItems: "center",
  },
});
