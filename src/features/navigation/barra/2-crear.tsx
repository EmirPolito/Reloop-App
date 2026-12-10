import { memo, useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { NavigationIcon } from "@/components/iconos/iconosBarraPerfil";
import { APARECER, TAMANO_ICONO_CREAR, type Estilos } from "./estilos";

/** Mismo fondo que el botón de enviar mensaje del chat; en modo oscuro va blanco */
const COLOR_BOTON_ENVIAR = "#101010";
const COLOR_BOTON_OSCURO = "#FFFFFF";

/** El botón redondo de crear, a la derecha de la cápsula: abre y cierra el menú de crear */
export const BotonCrear = memo(function BotonCrear({
  selected,
  onPress,
  isDark,
  styles,
}: {
  selected: boolean;
  onPress: () => void;
  isDark: boolean;
  styles: Estilos;
}) {
  const activo = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    activo.set(withTiming(selected ? 1 : 0, APARECER));
  }, [selected, activo]);

  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - activo.get() }));
  const activeStyle = useAnimatedStyle(() => ({ opacity: activo.get() }));

  // Claro: fondo negro e ícono blanco. Oscuro: fondo blanco e ícono negro
  const colorIcono = isDark ? "#000000" : "#FFFFFF";
  const colorInactivo = colorIcono;
  const colorActivo = colorIcono;

  return (
    <View style={[styles.sombra, styles.crearSombra]}>
      <View
        style={[
          styles.crearCirculo,
          {
            backgroundColor: isDark ? COLOR_BOTON_OSCURO : COLOR_BOTON_ENVIAR,
          },
        ]}
      >
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel="Publicar producto"
          onPress={onPress}
          scaleTo={0.93}
          style={styles.hueco}
        >
          <View style={styles.iconoCrear}>
            <Animated.View style={[styles.iconoCapa, inactiveStyle]}>
              <NavigationIcon
                name="add"
                size={TAMANO_ICONO_CREAR}
                color={colorInactivo}
              />
            </Animated.View>
            <Animated.View style={[styles.iconoCapa, activeStyle]}>
              <NavigationIcon
                name="add"
                size={TAMANO_ICONO_CREAR}
                color={colorActivo}
              />
            </Animated.View>
          </View>
        </PressableScale>
      </View>
    </View>
  );
});
