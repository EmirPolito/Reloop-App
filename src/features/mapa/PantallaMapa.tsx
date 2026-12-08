import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useNavegacion } from "@/features/navigation/useNavegacion";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";
import { BotonAccion, coloresMapa } from "./components/ui";
import { IntroUbicacion } from "./IntroUbicacion";
import { MapaInteractivo } from "./MapaInteractivo";
import { PermisoNecesario } from "./PermisoNecesario";
import { SimulacionEncuentro } from "./SimulacionEncuentro";
import { RECORRIDO_SIMULADO } from "./simulacion";
import { useMapa } from "./ProveedorMapa";

// Solo al simular: la pantalla de primera vez sale una vez por cada recarga de la app
let introVista = !RECORRIDO_SIMULADO;

/**
 * Puerta del mapa. Decide qué se ve según tres cosas que no son lo mismo: ser miembro UTSV,
 * lo que la persona aceptó en ReLoop y el permiso del teléfono. Solo con las tres hay mapa.
 */
export function PantallaMapa() {
  const { back } = useNavegacion();
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const mapa = useMapa();
  const [conIntro, setConIntro] = useState(!introVista);

  if (mapa.cargando) {
    return (
      <View style={[styles.centro, { backgroundColor: colores.fondo }]}>
        <ActivityIndicator color={colores.suave} />
      </View>
    );
  }

  if (!mapa.soportado || !mapa.esMiembro) {
    return (
      <View style={[styles.centro, { backgroundColor: colores.fondo }]}>
        <Text style={[styles.titulo, { color: colores.texto }]}>
          {mapa.soportado ? "El mapa es exclusivo de la UTSV" : "El mapa solo está en la app"}
        </Text>
        <Text style={[styles.texto, { color: colores.suave }]}>
          {mapa.soportado
            ? "Solo las personas de la Universidad Tecnológica del Sureste de Veracruz pueden usarlo."
            : "Ábrelo desde ReLoop en tu iPhone o Android."}
        </Text>
        <View style={styles.boton}>
          <BotonAccion texto="Regresar" isDark={isDark} onPress={back} />
        </View>
      </View>
    );
  }

  if (!mapa.config.consentimiento || conIntro) {
    return (
      <IntroUbicacion
        onSalir={back}
        onListo={() => {
          introVista = true;
          setConIntro(false);
        }}
      />
    );
  }
  if (mapa.permiso !== "concedido" || !mapa.serviciosActivos) {
    return <PermisoNecesario onSalir={back} />;
  }
  if (RECORRIDO_SIMULADO) {
    return <SimulacionEncuentro recorrido={RECORRIDO_SIMULADO} onSalir={back} />;
  }
  return <MapaInteractivo onSalir={back} />;
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, gap: 10 },
  titulo: { fontFamily: "Inter_800ExtraBold", fontSize: 22, letterSpacing: -0.5, textAlign: "center" },
  texto: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, textAlign: "center" },
  boton: { flexDirection: "row", marginTop: 16, alignSelf: "stretch" },
});
