import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import Animated, { ZoomIn, ZoomOut } from "react-native-reanimated";

import { coloresOnboarding } from "../temaOnboarding";

/** Botón redondo con la palomita, dentro de un campo: aparece al escribir */
export function BotonPalomita({
  isDark,
  onPress,
  cargando = false,
  deshabilitado = false,
  etiqueta = "Listo",
  tamano = 36,
}: {
  isDark: boolean;
  onPress: () => void;
  cargando?: boolean;
  deshabilitado?: boolean;
  etiqueta?: string;
  /** Lado del círculo (chico para usarlo dentro de una línea de texto) */
  tamano?: number;
}) {
  const c = coloresOnboarding(isDark);
  return (
    <Animated.View
      entering={ZoomIn.duration(160)}
      exiting={ZoomOut.duration(120)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{
          disabled: deshabilitado || cargando,
          busy: cargando,
        }}
        disabled={deshabilitado || cargando}
        hitSlop={6}
        onPress={onPress}
        style={({ pressed }) => [
          styles.palomita,
          {
            width: tamano,
            height: tamano,
            borderRadius: tamano / 2,
            backgroundColor: c.palomitaFondo,
          },
          (pressed || deshabilitado) && { opacity: 0.55 },
        ]}
      >
        {cargando ? (
          <ActivityIndicator size="small" color={c.palomitaIcono} />
        ) : (
          <Ionicons
            name="checkmark"
            size={Math.round(tamano * 0.53)}
            color={c.palomitaIcono}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  palomita: {
    alignItems: "center",
    justifyContent: "center",
  },
});
