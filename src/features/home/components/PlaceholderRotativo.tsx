import { useEffect, useState } from "react";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  useReducedMotion,
} from "react-native-reanimated";

import { useEnPausa } from "@/components/bloqueoScroll";
import {
  FRASE_BUSQUEDA_FIJA,
  FRASES_BUSQUEDA,
} from "@/features/busqueda/logica/frasesBusqueda";

/** Duración de cada cambio y pausa con la frase quieta */
const TRANSICION_MS = 300;
const PAUSA_MS = 2300;
const EASE = Easing.out(Easing.cubic);

/**
 * Texto que alterna frases dentro del buscador del inicio (el `placeholder` nativo no se
 * puede animar). Es decorativo para el lector de pantalla: el botón ya dice qué se busca.
 */
export function PlaceholderRotativo({
  style,
}: {
  style: StyleProp<TextStyle>;
}) {
  const reduceMotion = useReducedMotion();
  const [indice, setIndice] = useState(0);
  // Mientras la pantalla se desplaza no cambia de frase: la animación temblaría con el scroll
  const enPausa = useEnPausa();
  const rota = !reduceMotion && !enPausa;

  useEffect(() => {
    if (!rota) return;
    const intervalo = setInterval(
      () => setIndice((i) => (i + 1) % FRASES_BUSQUEDA.length),
      PAUSA_MS + TRANSICION_MS,
    );
    return () => clearInterval(intervalo);
  }, [rota]);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.capa}
    >
      {reduceMotion ? (
        <Animated.Text numberOfLines={1} style={style}>
          {FRASE_BUSQUEDA_FIJA}
        </Animated.Text>
      ) : (
        <Animated.Text
          key={indice}
          numberOfLines={1}
          // Entra desde abajo y sale hacia arriba
          entering={FadeInDown.duration(TRANSICION_MS)
            .easing(EASE)
            .withInitialValues({
              opacity: 0,
              transform: [{ translateY: 10 }],
            })}
          exiting={FadeOutUp.duration(TRANSICION_MS).easing(EASE)}
          style={[style, styles.frase]}
        >
          {FRASES_BUSQUEDA[indice]}
        </Animated.Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Todo el alto del buscador: sus frases van encima (absolutas) y sin esto medía 0
  capa: {
    flex: 1,
    alignSelf: "stretch",
    justifyContent: "center",
    overflow: "hidden",
  },
  // Las dos frases (la que entra y la que sale) se superponen en el mismo lugar
  frase: { position: "absolute", left: 0, right: 0 },
});
