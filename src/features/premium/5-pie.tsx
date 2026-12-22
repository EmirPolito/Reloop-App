import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { showComingSoonAlert } from "@/utils/alertas";
import { ContadorVencimiento } from "./components/ContadorVencimiento";
import { BLANCO, SUAVE_HOJA, TEXTO_HOJA, type TemaPremium } from "./estilos";
import { PREMIUM } from "./logica/contenidoPremium";

/** Transición del fondo oscuro a la hoja blanca del pie */
const FUNDIDO_HOJA: [string, string, string] = [
  "rgba(255,255,255,0)",
  "rgba(205,236,255,0.6)",
  BLANCO,
];

/**
 * El pie con el botón principal y los enlaces: en claro, sobre una hoja blanca con un fundido
 * arriba; en oscuro, directo sobre el fondo.
 */
export function PiePremium({
  tema,
  isDark,
  yaEsPremium,
  venceEn,
}: {
  tema: TemaPremium;
  isDark: boolean;
  yaEsPremium: boolean;
  /** Cuándo vence su Premium (ms), si lo tiene */
  venceEn: number | null;
}) {
  const insets = useSafeAreaInsets();
  const accionPrincipal = yaEsPremium ? "Reactivar membresía" : PREMIUM.accion;
  return (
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
          {
            paddingBottom: Math.max(insets.bottom, 12),
            backgroundColor: tema.hoja,
          },
        ]}
      >
        {venceEn !== null ? (
          <ContadorVencimiento venceEn={venceEn} isDark={isDark} />
        ) : null}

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
  );
}

const styles = StyleSheet.create({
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
