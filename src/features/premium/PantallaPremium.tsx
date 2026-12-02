import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { PressableScale } from "@/components/PressableScale";
import { PremiumBadge } from "@/components/ui/PremiumBadge";
import { ENTRADA_MODULO } from "@/constants/motion";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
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

const AZUL = "#0785FF";
const GRADIENTE_AZUL: [string, string] = ["#2075fd", "#00aafe"];
const AMARILLO_PALOMITA = "#00aafe";

const PREMIUM = {
  titulo: "Reloop premium",
  puntos: [
    "Insignia de verificación en tus avatares.",
    "Insignia de verificación junto a tu nombre.",
    "Tus publicaciones de primero en el feed.",
    "8 banners de anuncios durante el mes.",
    "24 horas disponibles por cada anuncio.",
  ],
  accionSecundaria: "Ver ejemplos de los beneficios",
  accion: "Obtener Premium",
};

function IconoPalomita({
  size = 19,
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
- ReLoop Premium y anuncios: pantalla sin scroll con contenido posicionado arriba,
- botón neutro, enlaces legales y opciones de suscripción fijas al pie.
 */
export function PantallaPremium() {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { back } = useNavegacion();
  const { uid } = useSessionUser();
  const premiumActivo = useIsPremium(uid);

  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#94A3B8" : "#6B6B6B";
  const boton = {
    backgroundColor: isDark ? "#ffffff1a" : "#ffffffb7",
    borderColor: "transparent",
  };
  /** Botón neutro debajo de los puntos: neutral-200 en claro y gris oscuro en oscuro */
  const botonNeutroFondo = isDark ? "#262626" : "#E5E5E5";
  const botonNeutroTexto = isDark ? "#FFFFFF" : "#171717";

  const yaEsPremium = premiumActivo;
  const mostrarRestaurar = !premiumActivo;
  const paddingInferior =
    insets.bottom > 0
      ? Math.max(insets.bottom - (mostrarRestaurar ? 6 : 10), 6)
      : 10;

  return (
    <View style={styles.pantalla}>
      <Animated.View
        entering={ENTRADA}
        style={[
          styles.contenido,
          {
            paddingTop: insets.top + 4,
            paddingBottom: paddingInferior,
          },
        ]}
      >
        {/* Bloque superior */}
        <View style={styles.zonaSuperior}>
          <View style={styles.encabezado}>
            {/* Parte superior con altura fija para mantener fijos el botón y enlaces legales */}
            <View style={styles.encabezadoArriba}>
              <View style={styles.icono}>
                <PremiumBadge size={164} color="#00aeffff" />
              </View>
              <Text
                accessibilityRole="header"
                style={[styles.titulo, { color: texto }]}
              >
                {PREMIUM.titulo}
              </Text>
              <View style={styles.puntos}>
                {PREMIUM.puntos.map((punto) => (
                  <View key={punto} style={styles.punto}>
                    <View style={styles.puntoIcono}>
                      <IconoPalomita />
                    </View>
                    <Text style={[styles.puntoTexto, { color: texto }]}>
                      {punto}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Botón neutro y enlaces legales: posición vertical fija */}
            <View style={styles.encabezadoAbajo}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={PREMIUM.accionSecundaria}
                onPress={() => showComingSoonAlert(PREMIUM.accionSecundaria)}
                scaleTo={0.97}
                style={[
                  styles.botonNeutro,
                  { backgroundColor: botonNeutroFondo },
                ]}
              >
                <Text
                  style={[styles.botonNeutroTexto, { color: botonNeutroTexto }]}
                >
                  {PREMIUM.accionSecundaria}
                </Text>
              </PressableScale>
              <View style={styles.legales}>
                <Text
                  onPress={() => showComingSoonAlert("Términos y condiciones")}
                  style={styles.legalLink}
                >
                  Términos y condiciones
                </Text>

                <Text
                  onPress={() => showComingSoonAlert("Política de privacidad")}
                  style={styles.legalLink}
                >
                  Política de privacidad
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Bloque inferior pegado al pie: espacio lateral de 15 */}
        <View style={styles.zonaInferior}>
          <View style={styles.botones}>
            {yaEsPremium ? (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Reactivar membresía"
                onPress={() => showComingSoonAlert("Reactivar membresía")}
                scaleTo={0.97}
                style={[
                  styles.cta,
                  styles.ctaSecundario,
                  { borderColor: AZUL },
                ]}
              >
                <Text style={[styles.ctaTexto, { color: AZUL }]}>
                  Reactivar membresía
                </Text>
              </PressableScale>
            ) : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={PREMIUM.accion}
                onPress={() => showComingSoonAlert(PREMIUM.accion)}
                scaleTo={0.97}
                style={styles.cta}
              >
                <LinearGradient
                  colors={GRADIENTE_AZUL}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.ctaTexto}>{PREMIUM.accion}</Text>
              </PressableScale>
            )}
          </View>

          {mostrarRestaurar ? (
            <Text
              onPress={() => showComingSoonAlert("Restaurar compra")}
              style={[styles.restaurar, { color: suave }]}
            >
              ¿Ya lo tienes?{" "}
              <Text style={[styles.restaurar, { color: AZUL }]}>
                Restaurar compra
              </Text>
            </Text>
          ) : null}
        </View>
      </Animated.View>

      {/* Barra flotante sin fondo */}
      <View style={[styles.barra, { top: insets.top + 8 }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={back}
          scaleTo={0.92}
          style={[styles.botonBarra, boton]}
        >
          <View style={{ transform: [{ translateX: -1.5 }] }}>
            <BackArrowIcon size={26} color={texto} />
          </View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Pantalla completa sin scroll
  pantalla: { flex: 1 },
  // Barra flotante con el botón de volver
  barra: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  // Botón redondo de volver
  botonBarra: {
    width: 45,
    height: 45,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  // Contenedor principal repartido en toda la pantalla
  contenido: {
    flex: 1,
    justifyContent: "space-between",
  },
  // Área superior alineada hacia arriba
  zonaSuperior: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 62,
  },
  // Encabezado del plan
  encabezado: {
    width: "100%",
    alignItems: "center",
  },
  // Contenido de arriba con altura fija para que el botón neutro no salte entre planes
  encabezadoArriba: {
    width: "100%",
    height: 365,
    alignItems: "center",
    paddingHorizontal: 15,
  },
  // Contenido inferior del bloque superior con margen lateral de 15
  encabezadoAbajo: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 15,
  },
  // Icono grande de arriba
  icono: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
  },
  // Título del plan
  titulo: {
    marginTop: -5,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
    fontSize: 29,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  // Lista de palomitas centrada
  puntos: {
    marginTop: 14,
    gap: 8.5,
    alignSelf: "center",
    maxWidth: "92%",
  },
  // Una palomita con su texto
  punto: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  puntoIcono: { flexShrink: 0, marginTop: 1 },
  puntoTexto: {
    flexShrink: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 19,
  },
  // Botón neutro largo debajo de las palomitas
  botonNeutro: {
    marginTop: 17,
    width: "100%",
    height: 54,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  botonNeutroTexto: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  // Enlaces legales debajo del botón neutro
  legales: {
    marginTop: 13.5,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 20,
  },
  legalLink: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: AZUL,
  },
  // Área inferior anclada abajo sin espacio sobrante al pie (margen lateral de 15)
  zonaInferior: {
    paddingHorizontal: 15,
    justifyContent: "flex-end",
    gap: 11,
  },
  // Columna de botones
  botones: { gap: 10 },
  // Botón principal
  cta: {
    height: 58,
    borderRadius: 9999,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaSecundario: { borderWidth: 1.5 },
  ctaTexto: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#FFFFFF" },
  // Enlace "¿Ya lo tienes? Restaurar compra"
  restaurar: {
    marginTop: -2,
    marginBottom: 2,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
});
