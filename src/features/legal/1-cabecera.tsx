import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { BotonBarra } from "@/components/ui/BotonBarra";
import { COLA_NEBLINA, Neblina } from "@/components/ui/Neblina";
import { Text } from "@/components/ui/Texto";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { coloresLegal } from "./estilos";

/** Icono del botón de volver (el mismo de los demás módulos) */
const ICONO_ATRAS = 28;
/** Scroll en el que la neblina termina de aparecer */
const TRAMO_NEBLINA = 24;
/** Lo que la neblina baja de más bajo la barra, además de su cola normal */
const EXTRA_NEBLINA = 16;
/** Cuánto baja, desde la hora, la parte que tapa casi por completo */
const BAJO_CORTE = 22;

/**
 * Encabezado flotante, sin tarjeta de fondo: botón de volver de cristal y título al centro. El
 * texto pasa por detrás y, al hacer scroll, aparece una neblina del color del fondo.
 */
export function CabeceraLegal({
  titulo,
  alto,
  desplazado,
  onLayout,
  onVolver,
}: {
  titulo: string;
  /** Alto medido de este encabezado (0 mientras no se mide) */
  alto: number;
  /** Cuánto se ha desplazado el texto */
  desplazado: SharedValue<number>;
  onLayout: (e: LayoutChangeEvent) => void;
  onVolver: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { texto } = coloresLegal(isDark);

  const estiloNeblina = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(desplazado.get() / TRAMO_NEBLINA, 0), 1),
  }));

  // Tapa por completo la hora y de ahí se desvanece a lo largo de la barra, hasta un poco debajo
  const paddingTop = insets.top + 8;
  const altoNeblina = alto + COLA_NEBLINA + EXTRA_NEBLINA;
  // La parte que tapa casi por completo baja hasta media altura del botón de volver
  const corteNeblina =
    alto > 0 ? (paddingTop + BAJO_CORTE) / altoNeblina : undefined;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.cabecera, { paddingTop }]}
      onLayout={onLayout}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.neblina, { height: altoNeblina }, estiloNeblina]}
      >
        <Neblina style={StyleSheet.absoluteFill} corte={corteNeblina} />
      </Animated.View>

      <View pointerEvents="box-none" style={styles.barra}>
        <BotonBarra etiqueta="Volver" onPress={onVolver}>
          <View style={{ transform: [{ translateX: -1.5 }] }}>
            <BackArrowIcon size={ICONO_ATRAS} color={texto} />
          </View>
        </BotonBarra>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          pointerEvents="none"
          style={[styles.titulo, { color: texto }]}
        >
          {titulo}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cabecera: { position: "absolute", top: 0, left: 0, right: 0 },
  neblina: { position: "absolute", top: 0, left: 0, right: 0 },
  barra: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  // Centrado en la barra, sin importar el ancho del botón
  titulo: {
    position: "absolute",
    left: 80,
    right: 80,
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
});
