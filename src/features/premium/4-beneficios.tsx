import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { G, Path, Polyline } from "react-native-svg";

import { FORMA } from "@/components/ui/InsigniaPremium";
import { Text } from "@/components/ui/Texto";
import { ENTRADA_MODULO } from "@/constants/animaciones";
import { usePantallaCompacta, type TemaPremium } from "./estilos";
import { PREMIUM } from "./logica/contenidoPremium";

const ENTRADA = FadeInDown.duration(ENTRADA_MODULO.timing.duration)
  .easing(ENTRADA_MODULO.timing.easing)
  .withInitialValues({
    transform: [{ translateY: ENTRADA_MODULO.desplazamiento }],
  });

/** La insignia de Premium, plana: rellena del color del texto, con la palomita calada */
function IconoInsignia({ color, fondo }: { color: string; fondo: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 22 22">
      <Path d={FORMA} fill={color} />
      <G transform="translate(5.5 5.5) scale(0.4583)">
        <Polyline
          points="5 12.5 10 17.5 19 7.5"
          fill="none"
          stroke={fondo}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

/** Chincheta rellena: "de primero en el feed" */
function IconoAnclado({ color }: { color: string }) {
  return (
    <Svg width={19.5} height={20} viewBox="0 0 24 24">
      <Path
        fill={color}
        d="M8 2h8a1.25 1.25 0 0 1 0 2.5h-.75v6.1l2.9 2.6c.5.45.18 1.3-.5 1.3h-4.9v6.75a.75.75 0 0 1-1.5 0V14.5H6.35c-.68 0-1-.85-.5-1.3l2.9-2.6V4.5H8A1.25 1.25 0 0 1 8 2Z"
      />
    </Svg>
  );
}

/** Boleto relleno (Iconly Bold "Ticket"): los banners de anuncios */
function IconoBoleto({ color }: { color: string }) {
  return (
    <Svg width={19.5} height={20} viewBox="0 0 24 24">
      <Path
        fill={color}
        transform="translate(2 4)"
        d="M10.4361702,0 C10.7611219,0 11.0251451,0.25648855 11.0251451,0.573106283 L11.0251451,2.97827363 C11.0251451,3.36347622 11.3539652,3.68291251 11.7504836,3.68291251 C12.1566731,3.68291251 12.4758221,3.36347622 12.4758221,2.97827363 L12.4758221,0.573106283 C12.4758221,0.25648855 12.7398453,0 13.065764,0 L16.2185687,0 C18.3075435,0 20,1.64415737 20,3.67351732 L20,6.04110393 C20,6.22900763 19.9226306,6.40751615 19.787234,6.53904874 C19.6518375,6.67058133 19.4680851,6.74574281 19.2746615,6.74574281 C18.5589942,6.74574281 17.9787234,7.3094539 17.9787234,7.99530241 C17.9787234,8.6858485 18.5522244,9.24674105 19.2611219,9.25425719 C19.6605416,9.25801527 20,9.52859659 20,9.91661773 L20,12.3264827 C20,14.3549031 18.3075435,16 16.2185687,16 L13.065764,16 C12.7398453,16 12.4758221,15.7435115 12.4758221,15.4268937 L12.4758221,13.3975338 C12.4758221,13.002936 12.1566731,12.6928949 11.7504836,12.6928949 C11.3539652,12.6928949 11.0251451,13.002936 11.0251451,13.3975338 L11.0251451,15.4268937 C11.0251451,15.7435115 10.7611219,16 10.4361702,16 L3.78143133,16 C1.70212766,16 0,14.3558426 0,12.3264827 L0,9.91661773 C0,9.52859659 0.339458414,9.25801527 0.738878143,9.25425719 C1.44874275,9.24674105 2.0212766,8.6858485 2.0212766,7.99530241 C2.0212766,7.32824427 1.46034816,6.82090429 0.725338491,6.82090429 C0.531914894,6.82090429 0.348162476,6.74574281 0.212765957,6.61421022 C0.0773694391,6.48267763 0,6.30416911 0,6.11626541 L0,3.68291251 C0,1.65731063 1.70599613,0 3.79110251,0 Z M11.7504836,5.70287728 C11.3539652,5.70287728 11.0251451,6.02231356 11.0251451,6.40751615 L11.0251451,10.1655901 C11.0251451,10.5507927 11.3539652,10.870229 11.7504836,10.870229 C12.1566731,10.870229 12.4758221,10.5507927 12.4758221,10.1655901 L12.4758221,6.40751615 C12.4758221,6.02231356 12.1566731,5.70287728 11.7504836,5.70287728 Z"
      />
    </Svg>
  );
}

/** El ícono de cada beneficio, en el orden de `PREMIUM.puntos` */
function IconoBeneficio({
  indice,
  tema,
}: {
  indice: number;
  tema: TemaPremium;
}) {
  if (indice < 2)
    return <IconoInsignia color={tema.titulo} fondo={tema.fondo} />;
  if (indice === 2) return <IconoAnclado color={tema.titulo} />;
  return <IconoBoleto color={tema.titulo} />;
}

/**
 * El título, debajo el precio en una línea y los beneficios con su ícono, sueltos (sin
 * cuadro), con la animación de entrada.
 */
export function BeneficiosPremium({ tema }: { tema: TemaPremium }) {
  const compacta = usePantallaCompacta();
  return (
    <Animated.View entering={ENTRADA} style={styles.textos}>
      <Text
        accessibilityRole="header"
        style={[
          styles.titulo,
          compacta && styles.tituloCompacto,
          { color: tema.titulo },
        ]}
      >
        {PREMIUM.titulo}
      </Text>
      <Text
        style={[
          styles.descripcion,
          compacta && styles.descripcionCompacta,
          { color: tema.descripcion },
        ]}
      >
        Suscríbete por solo{" "}
        <Text style={[styles.precio, { color: tema.titulo }]}>
          {PREMIUM.precio}
        </Text>
        /mes
      </Text>

      <View style={[styles.puntos, compacta && styles.puntosCompactos]}>
        {PREMIUM.puntos.map((punto, i) => (
          <View key={punto} style={styles.punto}>
            <IconoBeneficio indice={i} tema={tema} />
            {/* Cada uno en una sola línea: si no cabe, la letra se achica un poco */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[
                styles.puntoTexto,
                compacta && styles.puntoTextoCompacto,
                { color: tema.texto },
              ]}
            >
              {punto}
            </Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Título, precio y puntos (con la animación de entrada)
  textos: { alignSelf: "stretch", alignItems: "center" },
  titulo: {
    // Pegado a la insignia: su dibujo deja aire transparente abajo
    marginTop: -8,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  descripcion: {
    marginTop: 6,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    lineHeight: 20,
  },
  precio: { fontFamily: "Inter_500Medium" },
  // En pantallas bajas todo más junto
  tituloCompacto: { marginTop: -4, fontSize: 25, lineHeight: 30 },
  descripcionCompacta: { fontSize: 13 },
  puntoTextoCompacto: { fontSize: 13 },
  puntosCompactos: { marginTop: 12, gap: 10 },
  // Los beneficios alineados a la izquierda, sin cuadro
  puntos: {
    marginTop: 18,
    alignSelf: "stretch",
    gap: 14,
    paddingHorizontal: 8,
  },
  punto: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  puntoTexto: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
});
