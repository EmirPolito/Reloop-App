import { Ionicons } from "@expo/vector-icons";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { PressableScale } from "@/components/PresionableEscala";
import { useAvisos } from "@/features/avisos/logica/ProveedorAvisos";
import { IconoEditar } from "@/components/iconos/iconosApp";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { republishProduct } from "../logica/repositorioPublicaciones";
import type { Product } from "../logica/tipos";

const COLOR_ELIMINAR = "#FF6B6F";
/** Van sobre la foto oscurecida: blancos */
const COLOR_ICONO = "#FFFFFF";
const LADO = 38;
const GIRO = { duration: 520, easing: Easing.out(Easing.cubic) };

/** Dos flechas en círculo (republicar) — Lucide "repeat-2" */
function IconoRepetir({ size = 20, color = "#000000" }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="m2 9 3-3 3 3" />
      <Path d="M13 18H7a2 2 0 0 1-2-2V6" />
      <Path d="m22 15-3 3-3-3" />
      <Path d="M11 6h6a2 2 0 0 1 2 2v10" />
    </Svg>
  );
}

/**
 * Lo que va dentro de la foto de una publicación en el perfil propio, abajo, sobre el velo
 * oscuro y sin fondo: republicar, editar y eliminar. Republicar gira su icono 360° al
 * tocarlo y, si no se pudo, lo gira otra vez en sentido contrario; en ambos casos avisa arriba.
 */
export function AccionesPublicacion({
  item,
  onEditar,
  onEliminar,
}: {
  item: Product;
  onEditar: (item: Product) => void;
  onEliminar: (item: Product) => void;
}) {
  const { mostrar } = useAvisos();
  const giro = useSharedValue(0);
  const ocupado = useRef(false);

  const estiloGiro = useAnimatedStyle(() => ({
    transform: [{ rotate: `${giro.get()}deg` }],
  }));

  // Se guarda al terminar el giro, no al tocar: la escritura se aplica al instante en la lista
  // (la publicación sube a la primera posición y todo se vuelve a dibujar) y, a mitad del giro,
  // el icono saltaba de lugar y se trababa
  const guardar = async () => {
    try {
      await republishProduct(item.id);
      mostrar({
        tipo: "exito",
        titulo: "Publicación republicada",
        descripcion: `"${item.name}" se republicó correctamente.`,
      });
    } catch (error) {
      // No se pudo: gira 360° en sentido contrario
      giro.set(withTiming(giro.get() - 360, GIRO));
      mostrar({
        tipo: "error",
        titulo: "No se pudo republicar",
        descripcion: describeFirestoreError(error),
      });
    }
  };

  const alTerminarGiro = () => {
    ocupado.current = false;
    void guardar();
  };

  const republicar = () => {
    if (ocupado.current) return;
    ocupado.current = true;
    // Gira 360° hacia adelante; al terminar se libera el botón (sin esperar al servidor, que sin
    // conexión no confirma hasta reconectar) y se guarda
    giro.set(
      withTiming(giro.get() + 360, GIRO, (terminado) => {
        if (terminado) scheduleOnRN(alTerminarGiro);
      }),
    );
  };

  return (
    <View style={estilos.fila}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Republicar"
        onPress={republicar}
        scaleTo={0.9}
        style={estilos.boton}
      >
        <Animated.View style={estiloGiro}>
          <IconoRepetir size={22} color={COLOR_ICONO} />
        </Animated.View>
      </PressableScale>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Editar"
        onPress={() => onEditar(item)}
        scaleTo={0.9}
        style={estilos.boton}
      >
        <IconoEditar size={22} color={COLOR_ICONO} />
      </PressableScale>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Eliminar"
        onPress={() => onEliminar(item)}
        scaleTo={0.9}
        style={estilos.boton}
      >
        <Ionicons name="trash-outline" size={22} color={COLOR_ELIMINAR} />
      </PressableScale>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  boton: {
    width: LADO,
    height: LADO,
    borderRadius: LADO / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
