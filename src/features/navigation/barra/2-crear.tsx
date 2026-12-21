import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { AZULES_BANNER } from "@/constants/azulBanner";
import { NavigationIcon } from "@/components/iconos/iconosBarraPerfil";
import {
  PolvoTarjeta,
  useRelojPolvo,
} from "@/features/crear-publicacion/components/PolvoTarjeta";
import { APARECER, TAMANO_ICONO_CREAR, type Estilos } from "./estilos";

/** Partículas de polvo por capa: pocas, el botón es chico */
const PUNTOS_POLVO = 2;

/** El botón redondo de crear, a la derecha de la cápsula, con el degradado y el polvo del banner de Premium: abre y cierra el menú de crear */
export const BotonCrear = memo(function BotonCrear({
  selected,
  onPress,
  styles,
}: {
  selected: boolean;
  onPress: () => void;
  styles: Estilos;
}) {
  const activo = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    activo.set(withTiming(selected ? 1 : 0, APARECER));
  }, [selected, activo]);

  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - activo.get() }));
  const activeStyle = useAnimatedStyle(() => ({ opacity: activo.get() }));

  const reloj = useRelojPolvo();

  return (
    <View style={[styles.sombra, styles.crearSombra]}>
      <LinearGradient
        colors={AZULES_BANNER}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.crearCirculo}
      >
        <PolvoTarjeta semilla={3} reloj={reloj} puntos={PUNTOS_POLVO} />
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
                color="#FFFFFF"
              />
            </Animated.View>
            <Animated.View style={[styles.iconoCapa, activeStyle]}>
              <NavigationIcon
                name="add"
                size={TAMANO_ICONO_CREAR}
                color="#FFFFFF"
              />
            </Animated.View>
          </View>
        </PressableScale>
      </LinearGradient>
    </View>
  );
});
