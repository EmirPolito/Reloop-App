import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { ENTRADA_MODULO } from "@/constants/animaciones";
import { showComingSoonAlert } from "@/utils/alertas";
import { BLANCO, TEXTO_HOJA, type TemaPremium } from "./estilos";
import { PREMIUM } from "./logica/contenidoPremium";

const ENTRADA = FadeInDown.duration(ENTRADA_MODULO.timing.duration)
  .easing(ENTRADA_MODULO.timing.easing)
  .withInitialValues({
    transform: [{ translateY: ENTRADA_MODULO.desplazamiento }],
  });

const AMARILLO_PALOMITA = "#ffffffff";

function IconoPalomita({
  size = 18,
  color = AMARILLO_PALOMITA,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
        d="M12.7193 15.8427L12.5043 16.2237H11.6643L11.4113 15.8877C11.3963 15.8647 9.9093 13.6427 7.9873 12.4267L7.3523 12.0267L8.1543 10.7587L8.7873 11.1587C10.1723 12.0337 11.3223 13.3117 12.0003 14.1647C13.0653 12.5597 15.5593 9.21667 19.3843 6.50567C17.5973 4.24367 14.8363 2.78467 11.7373 2.78467C6.3613 2.78467 1.9873 7.15867 1.9873 12.5347C1.9873 17.9107 6.3613 22.2847 11.7373 22.2847C17.1133 22.2847 21.4873 17.9107 21.4873 12.5347C21.4873 10.7977 21.0253 9.16967 20.2263 7.75567C15.3933 11.2017 12.7483 15.7917 12.7193 15.8427Z"
      />
    </Svg>
  );
}

/**
 * Precio, título, los beneficios con su palomita, la descripción y "Ver ejemplos", con la
 * animación de entrada.
 */
export function BeneficiosPremium({ tema }: { tema: TemaPremium }) {
  return (
    <Animated.View entering={ENTRADA} style={styles.textos}>
      <View style={styles.precioFila}>
        <Text style={[styles.precio, { color: tema.titulo }]}>
          {PREMIUM.precio}
        </Text>
        <Text style={[styles.periodo, { color: tema.titulo }]}>
          {PREMIUM.periodo}
        </Text>
      </View>

      <Text
        accessibilityRole="header"
        style={[styles.titulo, { color: tema.titulo }]}
      >
        {PREMIUM.titulo}
      </Text>

      <View style={styles.puntos}>
        {PREMIUM.puntos.map((punto) => (
          <View key={punto} style={styles.punto}>
            <IconoPalomita color={tema.palomita} />
            <Text style={[styles.puntoTexto, { color: tema.texto }]}>
              {punto}
            </Text>
          </View>
        ))}
      </View>

      <Text style={[styles.descripcion, { color: tema.descripcion }]}>
        {PREMIUM.descripcion}
      </Text>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={PREMIUM.accionSecundaria}
        onPress={() => showComingSoonAlert(PREMIUM.accionSecundaria)}
        scaleTo={0.97}
        style={[
          styles.botonEjemplos,
          {
            backgroundColor: tema.ejemplosFondo,
            borderColor: tema.ejemplosBorde,
          },
        ]}
      >
        <Text
          style={[styles.botonEjemplosTexto, { color: tema.ejemplosTexto }]}
        >
          {PREMIUM.accionSecundaria}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Título, descripción y puntos (con la animación de entrada)
  textos: { alignSelf: "stretch", alignItems: "center" },
  // Pastilla blanca "Reloop Premium"
  etiqueta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingLeft: 9,
    paddingRight: 3,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: BLANCO,
  },
  etiquetaMarca: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11.5,
    color: TEXTO_HOJA,
  },
  etiquetaChip: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "#00aafe",
  },
  etiquetaChipTexto: {
    fontFamily: "Inter_500Medium",
    fontSize: 10.5,
    color: "#0785FF",
  },
  // Título grande en dos líneas
  titulo: {
    marginTop: 2,
    maxWidth: 260,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
    fontSize: 31,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: BLANCO,
  },
  // Descripción debajo de los puntos
  descripcion: {
    marginTop: 52,
    maxWidth: 290,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 13.5,
    lineHeight: 19,
    color: "#DCE4F0",
  },
  // Puntos alineados a la izquierda en un bloque centrado, misma distancia entre ellos
  puntos: {
    marginTop: 22,
    alignSelf: "center",
    alignItems: "flex-start",
    gap: 10,
  },
  punto: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  puntoTexto: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: "#E6ECF5",
  },
  // Precio arriba del título, en blanco sobre el fondo oscuro
  precioFila: {
    marginTop: 0,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 6,
  },
  precio: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
    letterSpacing: -0.4,
    color: BLANCO,
  },
  periodo: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: BLANCO,
  },
  // Botón translúcido de ejemplos debajo de la descripción
  botonEjemplos: {
    marginTop: 16,
    alignSelf: "stretch",
    height: 56,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  botonEjemplosTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: BLANCO,
  },
});
