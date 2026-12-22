import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { FondoPremium } from "./1-fondo";
import { CerrarPremium } from "./2-cerrar";
import { InsigniaPremiumGrande } from "./3-insignia";
import { BeneficiosPremium } from "./4-beneficios";
import { PiePremium } from "./5-pie";
import { FONDO_CIELO, FONDO_OSCURO, temaPremium } from "./estilos";
import { useIsPremium, useVencimientoPremium } from "./hooks/useMembresia";

/**
- ReLoop Premium: pantalla sin scroll. En claro, un cielo con manchas azules y nubes, y
- abajo una hoja blanca con los botones; en oscuro, fondo negro con un brillo azul abajo
- y los botones sobre él (sin hoja). Junta las secciones numeradas en el orden en que se ven.
 */
export function PantallaPremium() {
  const { isDark } = useAppTheme();
  const { back } = useNavegacion();
  const { uid } = useSessionUser();
  const yaEsPremium = useIsPremium(uid);
  const venceEn = useVencimientoPremium(uid);
  const tema = temaPremium(isDark);

  // Barra de estado clara sobre el fondo oscuro y oscura sobre el cielo, mientras está enfocada
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(isDark ? "light" : "dark");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );

  return (
    <View
      style={[
        styles.pantalla,
        { backgroundColor: isDark ? FONDO_OSCURO : FONDO_CIELO },
      ]}
    >
      <FondoPremium isDark={isDark} />
      <CerrarPremium tema={tema} onCerrar={back} />

      {/* Contenido arriba, cerca de la barra */}
      <View style={styles.zonaSuperior}>
        <InsigniaPremiumGrande />
        <BeneficiosPremium tema={tema} />
      </View>

      <PiePremium
        tema={tema}
        isDark={isDark}
        yaEsPremium={yaEsPremium}
        venceEn={venceEn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Pantalla completa sin scroll (el color de base va según el tema)
  pantalla: { flex: 1 },
  // Contenido que ocupa el espacio sobrante
  zonaSuperior: {
    flex: 1,
    alignItems: "center",
    // Arriba, cerca de la barra, en vez de centrado en el espacio libre
    justifyContent: "flex-start",
    paddingHorizontal: 24,
    paddingTop: 0,
  },
});
