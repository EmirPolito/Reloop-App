import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { showComingSoonAlert } from "@/utils/alertas";
import { ContadorVencimiento } from "./components/ContadorVencimiento";
import {
  BLANCO,
  SUAVE_HOJA,
  TEXTO_HOJA,
  usePantallaCompacta,
  type TemaPremium,
} from "./estilos";
import { PREMIUM } from "./logica/contenidoPremium";

/**
 * El pie: cuándo vence (en ceros si no tiene Premium), "Ver ejemplos", el botón principal y los enlaces, sobre
 * el fondo de la pantalla.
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
  // En pantallas bajas los botones son un poco más bajos
  const compacta = usePantallaCompacta();
  const altoBoton = compacta ? 48 : 56;
  const accionPrincipal = yaEsPremium ? "Reactivar membresía" : PREMIUM.accion;
  return (
    <View>
      <View
        style={[
          styles.hoja,
          {
            // Los enlaces bajan un poco, dentro de la zona del indicador de inicio
            paddingBottom: Math.max(insets.bottom - 12, 8),
            gap: compacta ? 9 : 12,
            backgroundColor: tema.hoja,
          },
        ]}
      >
        {/* Con aire debajo: el contador queda un poco más arriba de los botones. Sin Premium
            sale en ceros */}
        <View style={{ marginBottom: compacta ? 10 : 18 }}>
          <ContadorVencimiento venceEn={venceEn} isDark={isDark} />
        </View>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={PREMIUM.accionSecundaria}
          onPress={() => showComingSoonAlert(PREMIUM.accionSecundaria)}
          scaleTo={0.97}
          style={[
            styles.boton,
            { height: altoBoton, backgroundColor: tema.ejemplosFondo },
          ]}
        >
          <Text style={[styles.ejemplosTexto, { color: tema.ejemplosTexto }]}>
            {PREMIUM.accionSecundaria}
          </Text>
        </PressableScale>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={accionPrincipal}
          onPress={() => showComingSoonAlert(accionPrincipal)}
          scaleTo={0.97}
          style={[
            styles.boton,
            { height: altoBoton, backgroundColor: tema.cta },
          ]}
        >
          <Text style={[styles.ctaTexto, { color: tema.ctaTexto }]}>
            {accionPrincipal}
          </Text>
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
  // Pie con los botones (el fondo blanco solo en claro)
  hoja: {
    backgroundColor: BLANCO,
    paddingTop: 14,
    paddingHorizontal: 18,
  },
  // "Ver ejemplos" y el botón principal: el mismo alto, a todo lo ancho
  boton: {
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: TEXTO_HOJA,
  },
  ctaTexto: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: BLANCO,
  },
  ejemplosTexto: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  // Enlaces de texto simples
  enlaces: {
    // Un poco de aire arriba: los dos botones quedan apenas más arriba
    marginTop: 4,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 16,
    rowGap: 4,
  },
  enlaceTexto: {
    fontFamily: "Inter_400Regular",
    fontSize: 13.5,
    color: SUAVE_HOJA,
  },
});
