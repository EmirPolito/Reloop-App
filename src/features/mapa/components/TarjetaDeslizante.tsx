import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { margenBajoTarjeta, MARGEN_TARJETA } from "./piezasMapa";

/** Curva de las hojas de iOS: arranca con decisión y se asienta despacio */
const CURVA = Easing.bezier(0.32, 0.72, 0, 1);
/** Lo que baja de más para quedar del todo fuera de la pantalla */
const HOLGURA = 60;

function entra(valores: EntryAnimationsValues) {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: valores.targetHeight + HOLGURA }] },
    animations: { transform: [{ translateY: withTiming(0, { duration: 460, easing: CURVA }) }] },
  };
}

function sale(valores: ExitAnimationsValues) {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: 0 }] },
    animations: {
      transform: [{ translateY: withTiming(valores.currentHeight + HOLGURA, { duration: 320, easing: CURVA }) }],
    },
  };
}

/**
 * Donde van las tarjetas de abajo. Mide siempre lo mismo (no lo que la tarjeta): así la que sale
 * no brinca al quitarse su espacio.
 */
export function ZonaTarjetas({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[estilos.zona, { bottom: margenBajoTarjeta(insets.bottom) }]} pointerEvents="box-none">
      {children}
    </View>
  );
}

/** Una tarjeta que sube al aparecer y baja al irse; con otra `key`, entra una nueva */
export function TarjetaDeslizante({
  children,
  onAlto,
}: {
  children: ReactNode;
  onAlto: (alto: number) => void;
}) {
  return (
    <Animated.View
      entering={entra}
      exiting={sale}
      style={estilos.tarjeta}
      onLayout={(e) => onAlto(Math.round(e.nativeEvent.layout.height))}
    >
      {children}
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  zona: { position: "absolute", top: 0, left: MARGEN_TARJETA, right: MARGEN_TARJETA },
  // Pegada abajo por su cuenta: mientras una sale y otra entra, no se empujan
  tarjeta: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
