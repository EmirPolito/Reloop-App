import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { PressableScale } from "@/components/PressableScale";
import { PremiumBadge } from "@/components/ui/PremiumBadge";
import { ENTRADA_MODULO } from "@/constants/motion";
import { CloseXIcon } from "@/features/chats/components/IconosConversacion";
import { useNavegacion } from "@/features/navigation/useNavegacion";
import { useSessionUser } from "@/features/session/SessionUserProvider";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";
import { showComingSoonAlert } from "@/utils/alerts";
import { useIsPremium } from "./hooks/useMembership";

const ENTRADA = FadeInDown.duration(ENTRADA_MODULO.timing.duration)
  .easing(ENTRADA_MODULO.timing.easing)
  .withInitialValues({
    transform: [{ translateY: ENTRADA_MODULO.desplazamiento }],
  });

const FONDO_OSCURO = "#101010";
const BLANCO = "#FFFFFF";
const TEXTO_HOJA = "#101010";
const SUAVE_HOJA = "#6B6B6B";
const AMARILLO_PALOMITA = "#ffffffff";

/** Transición del fondo oscuro a la hoja blanca del pie */
const FUNDIDO_HOJA: [string, string, string] = [
  "rgba(255,255,255,0)",
  "rgba(205,236,255,0.6)",
  BLANCO,
];

const PREMIUM = {
  precio: "$99.99 MXN",
  periodo: "/ mes",
  titulo: "Reloop premium",
  puntos: [
    "Insignia de verificación en tus avatares",
    "Insignia de verificación junto a tu nombre",
    "Tus publicaciones de primero en el feed",
    "8 banners de anuncios durante el mes",
    "24 horas disponibles por cada anuncio",
  ],
  descripcion:
    "Gana la confianza de más personas y vende más rápido. Cancela cuando quieras.",
  accionSecundaria: "Ver ejemplos de los beneficios",
  accion: "Obtener Premium",
};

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

/** Fondo oscuro con brillos azules redondos en las esquinas */
function FondoBrillos() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        {/* Brillo arriba a la izquierda */}
        <RadialGradient id="brilloArriba" cx="0" cy="0" rx="0.85" ry="0.42">
          <Stop offset="0" stopColor="#2A8BFF" stopOpacity="1" />
          <Stop offset="0.45" stopColor="#0A52D6" stopOpacity="0.65" />
          <Stop offset="1" stopColor="#0A52D6" stopOpacity="0" />
        </RadialGradient>
        {/* Brillo abajo a la derecha */}
        <RadialGradient id="brilloAbajo" cx="1" cy="0.72" rx="0.8" ry="0.32">
          <Stop offset="0" stopColor="#5CCBFF" stopOpacity="1" />
          <Stop offset="0.45" stopColor="#0A6CFF" stopOpacity="0.6" />
          <Stop offset="1" stopColor="#0A6CFF" stopOpacity="0" />
        </RadialGradient>
        {/* Brillo cian abajo a la izquierda, junto a la hoja */}
        <RadialGradient id="brilloCian" cx="0" cy="0.78" rx="0.55" ry="0.12">
          <Stop offset="0" stopColor="#7FE3FF" stopOpacity="0.9" />
          <Stop offset="1" stopColor="#7FE3FF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={FONDO_OSCURO} />
      <Rect width="100%" height="100%" fill="url(#brilloArriba)" />
      <Rect width="100%" height="100%" fill="url(#brilloAbajo)" />
      <Rect width="100%" height="100%" fill="url(#brilloCian)" />
    </Svg>
  );
}

/**
- ReLoop Premium: pantalla sin scroll. Arriba fondo oscuro con brillos azules en
- las esquinas y el contenido centrado; abajo una hoja blanca con precio y botones.
 */
export function PantallaPremium() {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { back } = useNavegacion();
  const { uid } = useSessionUser();
  const premiumActivo = useIsPremium(uid);

  // Fondo siempre oscuro arriba: barra de estado clara mientras está enfocada
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );

  const yaEsPremium = premiumActivo;
  const accionPrincipal = yaEsPremium ? "Reactivar membresía" : PREMIUM.accion;
  const paddingInferior = Math.max(insets.bottom, 12);

  return (
    <View style={styles.pantalla}>
      <FondoBrillos />

      {/* Botón de cerrar arriba a la derecha */}
      <View style={[styles.barra, { marginTop: insets.top + 4 }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={back}
          scaleTo={0.92}
          style={styles.botonCerrar}
        >
          <CloseXIcon size={15} color={BLANCO} />
        </PressableScale>
      </View>

      {/* Contenido centrado sobre el fondo oscuro */}
      <View style={styles.zonaSuperior}>
        {/* Insignia fuera de la animación de entrada para que su brillo no se congele */}
        <View style={styles.icono}>
          <PremiumBadge size={140} color="#00aeffff" />
        </View>

        <Animated.View entering={ENTRADA} style={styles.textos}>
          <View style={styles.precioFila}>
            <Text style={styles.precio}>{PREMIUM.precio}</Text>
            <Text style={styles.periodo}>{PREMIUM.periodo}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.titulo}>
            {PREMIUM.titulo}
          </Text>

          <View style={styles.puntos}>
            {PREMIUM.puntos.map((punto) => (
              <View key={punto} style={styles.punto}>
                <IconoPalomita />
                <Text style={styles.puntoTexto}>{punto}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.descripcion}>{PREMIUM.descripcion}</Text>

          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={PREMIUM.accionSecundaria}
            onPress={() => showComingSoonAlert(PREMIUM.accionSecundaria)}
            scaleTo={0.97}
            style={styles.botonEjemplos}
          >
            <Text style={styles.botonEjemplosTexto}>
              {PREMIUM.accionSecundaria}
            </Text>
          </PressableScale>
        </Animated.View>
      </View>

      {/* Hoja blanca del pie */}
      <View>
        <LinearGradient
          colors={FUNDIDO_HOJA}
          locations={[0, 0.6, 1]}
          style={styles.fundido}
        />

        <View style={[styles.hoja, { paddingBottom: paddingInferior }]}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={accionPrincipal}
            onPress={() => showComingSoonAlert(accionPrincipal)}
            scaleTo={0.97}
            style={styles.cta}
          >
            <Text style={styles.ctaTexto}>{accionPrincipal}</Text>
          </PressableScale>

          <View style={styles.enlaces}>
            {!yaEsPremium ? (
              <Text
                onPress={() => showComingSoonAlert("Restaurar compra")}
                style={styles.enlaceTexto}
              >
                Restaurar compra
              </Text>
            ) : null}
            <Text
              onPress={() => showComingSoonAlert("Términos y condiciones")}
              style={styles.enlaceTexto}
            >
              Términos y condiciones
            </Text>
            <Text
              onPress={() => showComingSoonAlert("Política de privacidad")}
              style={styles.enlaceTexto}
            >
              Política de privacidad
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Pantalla completa sin scroll sobre base oscura
  pantalla: { flex: 1, backgroundColor: FONDO_OSCURO },
  // Fila del botón de cerrar
  barra: {
    height: 40,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  botonCerrar: {
    width: 30,
    height: 30,
    borderRadius: 9999,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  // Contenido centrado que ocupa el espacio sobrante
  zonaSuperior: {
    flex: 1,
    alignItems: "center",
    // Arriba, cerca de la barra, en vez de centrado en el espacio libre
    justifyContent: "flex-start",
    paddingHorizontal: 24,
    paddingTop: 0,
  },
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
  // Insignia
  icono: {
    marginTop: 0,
    height: 140,
    justifyContent: "center",
    alignItems: "center",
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
  // Fundido del fondo oscuro a la hoja blanca
  fundido: {
    position: "absolute",
    left: 0,
    right: 0,
    // Termina justo donde empieza la hoja para que no se vea un corte
    top: -150,
    height: 150,
  },
  // Hoja blanca del pie
  hoja: {
    backgroundColor: BLANCO,
    paddingTop: 14,
    paddingHorizontal: 18,
    gap: 12,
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
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  botonEjemplosTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: BLANCO,
  },
  // Botón principal negro con texto blanco
  cta: {
    height: 56,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: TEXTO_HOJA,
  },
  ctaTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: BLANCO,
  },
  // Enlaces de texto simples
  enlaces: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 16,
    rowGap: 4,
  },
  enlaceTexto: {
    fontFamily: "Inter_400Regular",
    fontSize: 11.5,
    color: SUAVE_HOJA,
  },
});
