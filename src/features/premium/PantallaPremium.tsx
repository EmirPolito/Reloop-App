import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { ALTO_CABECERA } from "@/features/home/1-cabecera";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { CabeceraPremium } from "./1-fondo";
import { CerrarPremium } from "./2-cerrar";
import { InsigniaPremiumGrande } from "./3-insignia";
import { BeneficiosPremium } from "./4-beneficios";
import { PiePremium } from "./5-pie";
import { temaPremium } from "./estilos";
import { useIsPremium, useVencimientoPremium } from "./hooks/useMembresia";

/** Aire entre las olas del header y la insignia */
const AIRE_INSIGNIA = 10;

/**
 * ReLoop Premium: pantalla sin scroll, sobre blanco (negro en oscuro). Arriba, el header azul
 * del inicio con insignias opacas y la X a la izquierda; debajo, la insignia grande, el título,
 * el precio y los beneficios; abajo, "Ver ejemplos" y el botón principal. Junta las secciones
 * numeradas en el orden en que se ven.
 */
export function PantallaPremium() {
  const { isDark } = useAppTheme();
  const { back } = useNavegacion();
  const { uid } = useSessionUser();
  const { top: arriba } = useSafeAreaInsets();
  const yaEsPremium = useIsPremium(uid);
  const venceEn = useVencimientoPremium(uid);
  const tema = temaPremium(isDark);

  // La hora va en blanco, sobre el azul, mientras está enfocada
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );

  return (
    <View style={[styles.pantalla, { backgroundColor: tema.fondo }]}>
      <CabeceraPremium arriba={arriba} />

      <View
        style={[
          styles.zonaSuperior,
          { paddingTop: arriba + ALTO_CABECERA + AIRE_INSIGNIA },
        ]}
      >
        <InsigniaPremiumGrande />
        <BeneficiosPremium tema={tema} />
      </View>

      <PiePremium
        tema={tema}
        isDark={isDark}
        yaEsPremium={yaEsPremium}
        venceEn={venceEn}
      />

      {/* Al final: encima del header */}
      <CerrarPremium arriba={arriba} onCerrar={back} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Pantalla completa sin scroll (el color de base va según el tema)
  pantalla: { flex: 1 },
  // Lo de arriba, desde debajo del header; el pie se queda abajo
  zonaSuperior: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 20,
  },
});
