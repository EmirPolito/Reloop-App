import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BotonCircularAtras } from "./components/BotonAtras";
import { BotonAccion, COLOR_MARCA, coloresMapa } from "./components/ui";
import { useMapaAcciones } from "./ProveedorMapa";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";

const PASOS = [
  {
    icono: "people-outline",
    titulo: "Solo aparece quien vende",
    texto:
      "Si ofreces algo que se entrega en la UTSV, te ven tus compañeros mientras ReLoop esté abierta y estés en el campus. Si solo compras, te ve únicamente el vendedor al que le pides algo.",
  },
  {
    icono: "swap-horizontal-outline",
    titulo: "Coordina compras en persona",
    texto:
      "Toca a alguien, pide lo que quieres comprar y, si acepta, verás en vivo cómo se acerca.",
  },
  {
    icono: "shield-checkmark-outline",
    titulo: "Tú tienes el control",
    texto:
      "Apaga tu visibilidad cuando quieras en Perfil › Aparecer en el mapa. Al hacerlo desapareces y dejamos de seguirte.",
  },
] as const;

/**
 * Primera vez que se abre el mapa: explica qué se comparte y pide el permiso. Al aceptar se
 * registra el consentimiento (queda en tu cuenta, no en tu perfil público) y se hace visible.
 */
export function IntroUbicacion({
  onSalir,
  onListo,
}: {
  onSalir: () => void;
  /** Ya aceptó y apareció en el mapa */
  onListo?: () => void;
}) {
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const insets = useSafeAreaInsets();
  const { mostrarme, abrirAjustes } = useMapaAcciones();
  const [cargando, setCargando] = useState(false);
  const [problema, setProblema] = useState<"bloqueado" | "denegado" | "sinServicio" | "error" | null>(null);

  const activar = async () => {
    setCargando(true);
    setProblema(null);
    try {
      const resultado = await mostrarme();
      if (resultado === "bloqueado" || resultado === "denegado" || resultado === "sinServicio" || resultado === "error") {
        setProblema(resultado);
      } else if (resultado === "pendiente") {
        setProblema("denegado");
      } else {
        onListo?.();
      }
    } finally {
      setCargando(false);
    }
  };

  const mensaje =
    problema === "bloqueado"
      ? "ReLoop no tiene permiso de ubicación. Actívalo en los Ajustes del teléfono y vuelve a intentarlo."
      : problema === "denegado"
        ? "Sin el permiso de ubicación no podemos mostrarte el mapa. Puedes volver a intentarlo cuando quieras."
        : problema === "sinServicio"
          ? "La ubicación de tu teléfono está apagada. Enciéndela e inténtalo de nuevo."
          : problema === "error"
            ? "No pudimos activarlo. Revisa tu conexión e inténtalo de nuevo."
            : null;

  return (
    <View style={[estilos.pantalla, { backgroundColor: colores.fondo }]}>
      <View style={[estilos.atras, { top: insets.top + 8 }]}>
        <BotonCircularAtras isDark={isDark} onPress={onSalir} />
      </View>
      <ScrollView
        contentContainerStyle={[
          estilos.contenido,
          { paddingTop: insets.top + 76, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.heroe} accessibilityRole="image" accessibilityLabel="Pin de ubicación sobre el campus">
          <View style={[estilos.onda, estilos.ondaGrande, { borderColor: COLOR_MARCA }]} />
          <View style={[estilos.onda, estilos.ondaMedia, { borderColor: COLOR_MARCA }]} />
          <View style={estilos.pin}>
            <Ionicons name="location" size={42} color="#FFFFFF" />
          </View>
        </View>

        <Text style={[estilos.titulo, { color: colores.texto }]}>
          Encuentra a tu comunidad en el campus
        </Text>
        <Text style={[estilos.subtitulo, { color: colores.suave }]}>
          Activa tu ubicación en tiempo real para aparecer en el mapa de la UTSV
          y que otros estudiantes puedan encontrarte para coordinar compras.
        </Text>

        <View style={estilos.pasos}>
          {PASOS.map((paso) => (
            <View key={paso.titulo} style={estilos.paso}>
              <View style={[estilos.icono, { backgroundColor: colores.relleno }]}>
                <Ionicons name={paso.icono} size={22} color={colores.texto} />
              </View>
              <View style={estilos.pasoTextos}>
                <Text style={[estilos.pasoTitulo, { color: colores.texto }]}>{paso.titulo}</Text>
                <Text style={[estilos.pasoTexto, { color: colores.suave }]}>{paso.texto}</Text>
              </View>
            </View>
          ))}
        </View>

        {mensaje ? (
          <Text accessibilityRole="alert" style={estilos.problema}>
            {mensaje}
          </Text>
        ) : null}

        <View style={estilos.botones}>
          {problema === "bloqueado" ? (
            <BotonAccion texto="Abrir Ajustes" onPress={abrirAjustes} isDark={isDark} />
          ) : (
            <BotonAccion texto="Activar ubicación" icono="navigate" onPress={activar} isDark={isDark} cargando={cargando} />
          )}
        </View>
        <View style={estilos.botones}>
          <BotonAccion texto="Ahora no" variante="suave" onPress={onSalir} isDark={isDark} deshabilitado={cargando} />
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  atras: { position: "absolute", left: 16, zIndex: 5 },
  contenido: { paddingHorizontal: 24, alignItems: "stretch" },
  heroe: { height: 190, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  onda: { position: "absolute", borderWidth: 1.5, borderRadius: 999, opacity: 0.18 },
  ondaGrande: { width: 180, height: 180 },
  ondaMedia: { width: 130, height: 130, opacity: 0.3 },
  pin: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLOR_MARCA,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 10px 26px rgba(28,119,255,0.4)",
  },
  titulo: { fontFamily: "Inter_800ExtraBold", fontSize: 28, lineHeight: 33, letterSpacing: -0.8, textAlign: "center" },
  subtitulo: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, textAlign: "center", marginTop: 10 },
  pasos: { marginTop: 28, gap: 18 },
  paso: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  icono: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pasoTextos: { flex: 1, gap: 2 },
  pasoTitulo: { fontFamily: "Inter_700Bold", fontSize: 15.5, letterSpacing: -0.2 },
  pasoTexto: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  problema: { color: "#EF4444", fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: 20 },
  botones: { flexDirection: "row", marginTop: 14 },
});
