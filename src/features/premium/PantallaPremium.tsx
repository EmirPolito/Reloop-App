import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { PressableScale } from "@/components/PresionableEscala";
import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { ENTRADA_MODULO } from "@/constants/animaciones";
import { CloseXIcon } from "@/features/chats/components/IconosConversacion";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { showComingSoonAlert } from "@/utils/alertas";
import { useIsPremium } from "./hooks/useMembresia";

const ENTRADA = FadeInDown.duration(ENTRADA_MODULO.timing.duration)
  .easing(ENTRADA_MODULO.timing.easing)
  .withInitialValues({
    transform: [{ translateY: ENTRADA_MODULO.desplazamiento }],
  });

const FONDO_OSCURO = "#050505";
/** Azul pálido de base del fondo claro (cielo) */
const FONDO_CIELO = "#DCEEFF";
const BLANCO = "#FFFFFF";
const TEXTO_HOJA = "#101010";
const SUAVE_HOJA = "#6B6B6B";
const AMARILLO_PALOMITA = "#ffffffff";

/** Colores del contenido sobre el fondo: blancos en oscuro, azul marino sobre el cielo claro */
function temaPremium(isDark: boolean) {
  return isDark
    ? {
        titulo: BLANCO,
        texto: "#E6ECF5",
        descripcion: "#DCE4F0",
        palomita: "#4D9DFF",
        insignia: "#00aeffff",
        cerrarFondo: "rgba(255,255,255,0.1)",
        cerrarIcono: BLANCO,
        ejemplosFondo: "rgba(255,255,255,0.12)",
        ejemplosBorde: "transparent",
        ejemplosTexto: BLANCO,
        hoja: "transparent",
        cta: "#1673E8",
        enlace: "rgba(255,255,255,0.75)",
      }
    : {
        titulo: "#0A1F44",
        texto: "#1E3A5F",
        descripcion: "#3D5A80",
        palomita: "#1673E8",
        insignia: "#1E8BFF",
        cerrarFondo: "rgba(255,255,255,0.6)",
        cerrarIcono: "#0A1F44",
        ejemplosFondo: "rgba(255,255,255,0.55)",
        ejemplosBorde: "rgba(255,255,255,0.9)",
        ejemplosTexto: "#0A1F44",
        hoja: BLANCO,
        cta: TEXTO_HOJA,
        enlace: SUAVE_HOJA,
      };
}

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

/**
- ReLoop Premium: pantalla sin scroll. En claro, un cielo con manchas azules y nubes, y
- abajo una hoja blanca con los botones; en oscuro, fondo negro con un brillo azul abajo
- y los botones sobre él (sin hoja).
 */
export function PantallaPremium() {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { back } = useNavegacion();
  const { uid } = useSessionUser();
  const premiumActivo = useIsPremium(uid);

  const tema = temaPremium(isDark);

  // Barra de estado clara sobre el fondo oscuro y oscura sobre el cielo, mientras está enfocada
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(isDark ? "light" : "dark");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );

  const yaEsPremium = premiumActivo;
  const accionPrincipal = yaEsPremium ? "Reactivar membresía" : PREMIUM.accion;
  const paddingInferior = Math.max(insets.bottom, 12);

  return (
    <View
      style={[
        styles.pantalla,
        { backgroundColor: isDark ? FONDO_OSCURO : FONDO_CIELO },
      ]}
    >
      {isDark ? <FondoBrillos /> : <FondoCielo />}

      {/* Botón de cerrar arriba a la derecha */}
      <View style={[styles.barra, { marginTop: insets.top + 4 }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={back}
          scaleTo={0.92}
          style={[styles.botonCerrar, { backgroundColor: tema.cerrarFondo }]}
        >
          <CloseXIcon size={18} color={tema.cerrarIcono} />
        </PressableScale>
      </View>

      {/* Contenido centrado sobre el fondo oscuro */}
      <View style={styles.zonaSuperior}>
        {/* Insignia fuera de la animación de entrada para que su brillo no se congele */}
        <View style={styles.icono}>
          <PremiumBadge size={140} color={tema.insignia} />
        </View>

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
      </View>

      {/* Pie con los botones (hoja blanca en claro) */}
      <View>
        {/* En oscuro no hay hoja: todo va sobre el fondo negro */}
        {isDark ? null : (
          <LinearGradient
            colors={FUNDIDO_HOJA}
            locations={[0, 0.6, 1]}
            style={styles.fundido}
          />
        )}

        <View
          style={[
            styles.hoja,
            { paddingBottom: paddingInferior, backgroundColor: tema.hoja },
          ]}
        >
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={accionPrincipal}
            onPress={() => showComingSoonAlert(accionPrincipal)}
            scaleTo={0.97}
            style={[styles.cta, { backgroundColor: tema.cta }]}
          >
            <Text style={styles.ctaTexto}>{accionPrincipal}</Text>
          </PressableScale>

          <View style={styles.enlaces}>
            {!yaEsPremium ? (
              <Text
                onPress={() => showComingSoonAlert("Restaurar compra")}
                style={[styles.enlaceTexto, { color: tema.enlace }]}
              >
                Restaurar compra
              </Text>
            ) : null}
            <Text
              onPress={() => showComingSoonAlert("Términos y condiciones")}
              style={[styles.enlaceTexto, { color: tema.enlace }]}
            >
              Términos y condiciones
            </Text>
            <Text
              onPress={() => showComingSoonAlert("Política de privacidad")}
              style={[styles.enlaceTexto, { color: tema.enlace }]}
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
  // Pantalla completa sin scroll (el color de base va según el tema)
  pantalla: { flex: 1 },
  // Fila del botón de cerrar
  barra: {
    height: 40,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  botonCerrar: {
    width: 38,
    height: 38,
    borderRadius: 9999,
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
  // Pie con los botones (el fondo blanco solo en claro)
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
    borderWidth: 1,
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
    fontSize: 12.5,
    color: SUAVE_HOJA,
  },
});
