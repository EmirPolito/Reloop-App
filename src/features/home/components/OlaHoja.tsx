import { memo } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { AZULES_BANNER } from "@/constants/azulBanner";
import { VELO } from "./FondoInicio";

/** Lo que sube y baja la ola */
const AMPLITUD = 5;
/** Ancho de una ola completa (una cresta y un valle) */
const PERIODO = 34;
/** Alto de la ola: de lo más alto de la hoja a lo más hondo del azul */
export const ALTO_OLA = AMPLITUD * 2;

/**
 * El azul que baja entre las olas: de un poco arriba del borde hasta la línea ondulada (curvas
 * que se reflejan solas, iguales de orilla a orilla).
 */
function caminoAzul(ancho: number) {
  let d = `M0 ${AMPLITUD} Q${PERIODO / 4} 0 ${PERIODO / 2} ${AMPLITUD}`;
  for (let x = PERIODO; x <= ancho + PERIODO; x += PERIODO / 2) {
    d += ` T${x} ${AMPLITUD}`;
  }
  return `${d} L${ancho + PERIODO} -1 L0 -1 Z`;
}

/**
 * El borde ondulado de la hoja del inicio. Son las puntas del azul del header (los mismos dos
 * tonos de izquierda a derecha y su velo) dibujadas encima de la hoja: lo que sube al hacer
 * scroll se esconde detrás de las olas, no en una línea recta.
 */
export const OlaHoja = memo(function OlaHoja({
  top,
}: {
  /** Dónde empieza la hoja (lo más alto de sus olas) */
  top: number;
}) {
  const { width } = useWindowDimensions();
  const camino = caminoAzul(width);
  return (
    <Svg
      pointerEvents="none"
      width={width}
      height={ALTO_OLA}
      style={[styles.ola, { top }]}
    >
      <Defs>
        <LinearGradient
          id="ola-azul"
          x1="0"
          y1="0"
          x2={width}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor={AZULES_BANNER[0]} />
          <Stop offset="1" stopColor={AZULES_BANNER[1]} />
        </LinearGradient>
      </Defs>
      <Path d={camino} fill="url(#ola-azul)" />
      <Path d={camino} fill={VELO} />
    </Svg>
  );
});

const styles = StyleSheet.create({
  ola: { position: "absolute", left: 0 },
});
