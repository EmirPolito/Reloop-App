import { StyleSheet } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { FONDO_CIELO, FONDO_OSCURO } from "./estilos";

/** El fondo de toda la pantalla: cielo en claro, negro con brillo azul en oscuro */
export function FondoPremium({ isDark }: { isDark: boolean }) {
  return isDark ? <FondoBrillos /> : <FondoCielo />;
}

/**
 * Fondo claro tipo cielo: manchas de azules y blancas repartidas (no un degradado de
 * arriba a abajo), como nubes difuminadas sobre un azul pálido.
 */
function FondoCielo() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        {/* Azul cielo arriba a la izquierda */}
        <RadialGradient
          id="cieloArriba"
          cx="0.08"
          cy="0.04"
          rx="0.95"
          ry="0.38"
        >
          <Stop offset="0" stopColor="#6FBBFF" stopOpacity="0.95" />
          <Stop offset="0.55" stopColor="#8CCBFF" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#8CCBFF" stopOpacity="0" />
        </RadialGradient>
        {/* Azul más intenso a la derecha, a media altura */}
        <RadialGradient id="cieloDerecha" cx="1" cy="0.4" rx="0.75" ry="0.3">
          <Stop offset="0" stopColor="#3D9BFF" stopOpacity="0.75" />
          <Stop offset="0.5" stopColor="#5AAEFF" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#5AAEFF" stopOpacity="0" />
        </RadialGradient>
        {/* Celeste abajo a la izquierda */}
        <RadialGradient id="cieloCian" cx="0" cy="0.72" rx="0.75" ry="0.24">
          <Stop offset="0" stopColor="#8FDFFF" stopOpacity="0.9" />
          <Stop offset="1" stopColor="#8FDFFF" stopOpacity="0" />
        </RadialGradient>
        {/* Nubes: manchas blancas difuminadas */}
        <RadialGradient id="nubeCentro" cx="0.42" cy="0.3" rx="0.55" ry="0.2">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="nubeEsquina" cx="0.9" cy="0.07" rx="0.45" ry="0.16">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="nubeAbajo" cx="0.7" cy="0.62" rx="0.5" ry="0.15">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.6" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={FONDO_CIELO} />
      <Rect width="100%" height="100%" fill="url(#cieloArriba)" />
      <Rect width="100%" height="100%" fill="url(#cieloDerecha)" />
      <Rect width="100%" height="100%" fill="url(#cieloCian)" />
      <Rect width="100%" height="100%" fill="url(#nubeCentro)" />
      <Rect width="100%" height="100%" fill="url(#nubeEsquina)" />
      <Rect width="100%" height="100%" fill="url(#nubeAbajo)" />
    </Svg>
  );
}

/** Fondo oscuro: negro con un brillo azul que sube desde abajo */
function FondoBrillos() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <RadialGradient id="brilloAbajo" cx="0.5" cy="1.02" rx="0.95" ry="0.3">
          <Stop offset="0" stopColor="#1673E8" stopOpacity="0.75" />
          <Stop offset="0.5" stopColor="#0A4FC2" stopOpacity="0.3" />
          <Stop offset="1" stopColor="#0A4FC2" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={FONDO_OSCURO} />
      <Rect width="100%" height="100%" fill="url(#brilloAbajo)" />
    </Svg>
  );
}
