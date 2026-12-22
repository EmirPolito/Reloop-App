import * as Haptics from "expo-haptics";
import { memo, useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { EASE_OUT_CUBIC } from "@/constants/animaciones";
import {
  ALTO_CAPSULA,
  bottomInsetBarra,
} from "@/features/navigation/barra/estilos";

const LADO = 48;
const TAMANO_ICONO = 36;
/** Aire entre este botón y el de crear */
const SEPARACION = 8;
/** Margen de la barra de navegación a los lados: el botón va centrado con el de crear */
const MARGEN_BARRA = 18;

const APARECER = { duration: 260, easing: EASE_OUT_CUBIC };
const SALIR = { duration: 240, easing: EASE_OUT_CUBIC };
/**
 * El salto que invita a subir: se agacha, salta estirándose, cae suave y se acomoda. Lo hace dos
 * veces y se queda quieta. La altura y el estirón duran lo mismo: van a la par
 */
const VECES = 2;
const SUAVE = Easing.inOut(Easing.quad);
const ALTO_SALTO = 16;
const AGACHARSE_MS = 110;
const SUBIR_MS = 230;
const CAER_MS = 240;
const ACOMODARSE_MS = 180;
/** Al tocarla se va flotando hacia arriba */
const VUELO = { duration: 420, easing: Easing.out(Easing.quad) };
const ALTURA_VUELO = 36;

/**
 * Flecha para volver arriba, encima del botón de crear: solo el icono, en dos tonos. Aparece
 * cuando ya se bajó bastante (`lejos` = 1) y, al tocarla, se va flotando mientras la lista regresa.
 */
export const BotonArriba = memo(function BotonArriba({
  lejos,
  onPress,
}: {
  lejos: SharedValue<number>;
  onPress: () => void;
}) {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  // Escondido no debe recibir toques
  const [visible, setVisible] = useState(false);
  const aparece = useSharedValue(0);
  const vuelo = useSharedValue(0);
  const altura = useSharedValue(0);
  const estiron = useSharedValue(1);

  useAnimatedReaction(
    () => lejos.get(),
    (actual, anterior) => {
      if (actual === (anterior ?? 0)) return;
      scheduleOnRN(setVisible, actual === 1);
      if (actual === 1) {
        vuelo.set(0);
        aparece.set(withTiming(1, APARECER));
        altura.set(0);
        altura.set(
          withDelay(
            APARECER.duration,
            withRepeat(
              withSequence(
                withDelay(
                  AGACHARSE_MS,
                  withTiming(-ALTO_SALTO, {
                    duration: SUBIR_MS,
                    easing: Easing.out(Easing.quad),
                  }),
                ),
                withTiming(0, {
                  duration: CAER_MS,
                  easing: Easing.in(Easing.quad),
                }),
                withTiming(0, { duration: ACOMODARSE_MS }),
              ),
              VECES,
            ),
          ),
        );
        estiron.set(1);
        estiron.set(
          withDelay(
            APARECER.duration,
            withRepeat(
              withSequence(
                withTiming(0.9, { duration: AGACHARSE_MS, easing: SUAVE }),
                withTiming(1.07, { duration: SUBIR_MS / 2, easing: SUAVE }),
                withTiming(1, { duration: SUBIR_MS / 2, easing: SUAVE }),
                withDelay(
                  CAER_MS,
                  withTiming(0.95, {
                    duration: ACOMODARSE_MS / 3,
                    easing: EASE_OUT_CUBIC,
                  }),
                ),
                withTiming(1, {
                  duration: (ACOMODARSE_MS * 2) / 3,
                  easing: SUAVE,
                }),
              ),
              VECES,
            ),
          ),
        );
      } else if (vuelo.get() === 0) {
        aparece.set(withTiming(0, SALIR));
      }
    },
  );

  const tocar = useCallback(() => {
    setVisible(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined,
    );
    // Desde ya distinto de 0: marca que se va flotando, no con la salida normal
    vuelo.set(0.001);
    vuelo.set(
      withTiming(1, VUELO, (terminado) => {
        if (!terminado) return;
        aparece.set(0);
        vuelo.set(0);
      }),
    );
    onPress();
  }, [vuelo, aparece, onPress]);

  const estilo = useAnimatedStyle(() => {
    const v = vuelo.get();
    return {
      opacity: aparece.get() * (1 - v),
      transform: [
        { translateY: altura.get() - v * ALTURA_VUELO },
        { scaleX: 2 - estiron.get() },
        { scaleY: estiron.get() },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      style={[
        estilos.lugar,
        { bottom: bottomInsetBarra(insets.bottom) + ALTO_CAPSULA + SEPARACION },
        estilo,
      ]}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Volver arriba"
        onPress={tocar}
        scaleTo={0.92}
        style={estilos.boton}
      >
        <IconoFlechaArriba isDark={isDark} />
      </PressableScale>
    </Animated.View>
  );
});

const ASTA = "M12.2446 4.5V13.123M12.2446 16.7271V19.5001";
const PUNTA =
  "M18.2751 10.5502C18.2751 10.5502 15.0151 4.50024 12.2551 4.50024C9.4851 4.50024 6.2251 10.5502 6.2251 10.5502";

/**
 * La punta en negro y el asta en gris (en oscuro, blanca y gris); el contorno la separa de las
 * fotos
 */
function IconoFlechaArriba({ isDark }: { isDark: boolean }) {
  const trazo = {
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <Svg
      width={TAMANO_ICONO}
      height={TAMANO_ICONO}
      viewBox="0 0 24 24"
      fill="none"
    >
      <Path
        d={ASTA + PUNTA}
        {...trazo}
        stroke={isDark ? "#000000" : "#FFFFFF"}
        strokeOpacity={0.9}
        strokeWidth={3.6}
      />
      <Path d={ASTA} {...trazo} stroke={isDark ? "#A1A1AA" : "#7C7F87"} />
      <Path d={PUNTA} {...trazo} stroke={isDark ? "#FFFFFF" : "#101010"} />
    </Svg>
  );
}

const estilos = StyleSheet.create({
  lugar: {
    position: "absolute",
    // Se agacha y se estira apoyada en su base
    transformOrigin: "bottom center",
    right: MARGEN_BARRA + (ALTO_CAPSULA - LADO) / 2,
  },
  boton: {
    width: LADO,
    height: LADO,
    alignItems: "center",
    justifyContent: "center",
  },
});
