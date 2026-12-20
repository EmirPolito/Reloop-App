import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { OrbAvatar } from "@/components/ui/AvatarOrbe";
import { IconoUsuarios } from "@/components/iconos/iconosApp";
import { BotonCircularAtras } from "./components/BotonAtras";
import { IconoOjo } from "./components/IconoOjo";
import { IconoMapa } from "./components/IconoMapa";
import { BotonAccion, COLOR_MARCA, coloresMapa } from "./components/piezasMapa";
import { useMapaAcciones } from "./logica/ProveedorMapa";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";

const PASOS = [
  { icono: "vendes", titulo: "Si vendes", texto: "Te ven en la UTSV con ReLoop abierta" },
  { icono: "compras", titulo: "Si compras", texto: "Solo te ve a quien le pides algo" },
  { icono: "control", titulo: "Tú decides", texto: "Apágalo en Perfil cuando quieras" },
] as const;

function IconoPaso({ icono, color }: { icono: (typeof PASOS)[number]["icono"]; color: string }) {
  if (icono === "vendes") return <IconoUsuarios size={21} color={color} />;
  if (icono === "compras") return <IconoMapa size={22} color={color} />;
  return <IconoOjo abierto size={22} color={color} />;
}

/** Un trozo de mapa con gente alrededor: lo que se va a ver al activar */
function Vista({ isDark }: { isDark: boolean }) {
  const calle = isDark ? "#2A2F35" : "#E0E0DE";
  return (
    <View
      style={[estilos.vista, { backgroundColor: isDark ? "#121417" : "#F2F3F0" }]}
      accessibilityRole="image"
      accessibilityLabel="Compañeros cercanos en el mapa del campus"
    >
      <Svg width="100%" height="100%" viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice">
        <Path d="M-10 140 L110 108 L330 128 M96 -10 L110 108 L132 200 M236 -10 L222 119 M-10 46 L103 54" stroke={calle} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M160 113 L222 119 L228 66" stroke={isDark ? "#E5E7EB" : "#3F454D"} strokeWidth={3} strokeDasharray="6 6" fill="none" />
      </Svg>
      <View style={[estilos.persona, { left: "14%", top: "14%" }]}>
        <OrbAvatar orb={1} name="Ana" size={40} />
      </View>
      <View style={[estilos.persona, { right: "17%", top: "16%" }]}>
        <OrbAvatar orb={3} name="Luis" size={46} />
      </View>
      <View style={[estilos.persona, { right: "10%", bottom: "9%" }]}>
        <OrbAvatar orb={5} name="Mar" size={34} />
      </View>
      <View style={[estilos.pin, { left: "43%", top: "42%" }]}>
        <IconoMapa size={26} color="#FFFFFF" />
      </View>
    </View>
  );
}

/**
 * Primera vez que se abre el mapa (o tras apagar el interruptor del perfil): explica qué se comparte y pide el permiso. Al aceptar se
 * registra el consentimiento (queda en tu cuenta, no en tu perfil público) y se hace visible.
 */
export function IntroUbicacion({ onSalir }: { onSalir: () => void }) {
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
        contentContainerStyle={[estilos.contenido, { paddingTop: insets.top + 68 }]}
        showsVerticalScrollIndicator={false}
      >
        <Vista isDark={isDark} />

        <Text style={[estilos.titulo, { color: colores.texto }]}>Tu campus, en vivo</Text>
        <Text style={[estilos.subtitulo, { color: colores.suave }]}>Compra y entrega en persona.</Text>

        <View style={estilos.pasos}>
          {PASOS.map((paso) => (
            <View key={paso.titulo} style={estilos.paso}>
              <View style={[estilos.icono, { backgroundColor: colores.relleno }]}>
                <IconoPaso icono={paso.icono} color={colores.texto} />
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

      </ScrollView>

      {/* Fijos abajo: siempre a la vista */}
      <View style={[estilos.pie, { paddingBottom: insets.bottom + 12 }]}>
        <View style={estilos.botones}>
          {problema === "bloqueado" ? (
            <BotonAccion texto="Abrir Ajustes" onPress={abrirAjustes} isDark={isDark} />
          ) : (
            <BotonAccion texto="Activar ubicación" onPress={activar} isDark={isDark} cargando={cargando} />
          )}
        </View>
        <View style={estilos.botones}>
          <BotonAccion texto="Ahora no" variante="suave" onPress={onSalir} isDark={isDark} deshabilitado={cargando} />
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  atras: { position: "absolute", left: 16, zIndex: 5 },
  contenido: { paddingHorizontal: 24, paddingBottom: 16 },
  vista: { height: 220, borderRadius: 30, overflow: "hidden" },
  persona: { position: "absolute", borderRadius: 999, borderWidth: 2.5, borderColor: "#FFFFFF", boxShadow: "0 4px 12px rgba(0,0,0,0.14)" },
  pin: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLOR_MARCA,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 20px rgba(28,119,255,0.4)",
  },
  titulo: { fontFamily: "Inter_700Bold", fontSize: 26, letterSpacing: -0.8, marginTop: 28 },
  subtitulo: { fontFamily: "Inter_400Regular", fontSize: 14.5, marginTop: 6 },
  pasos: { marginTop: 24, gap: 16 },
  paso: { flexDirection: "row", gap: 14, alignItems: "center" },
  icono: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  pasoTextos: { flex: 1, gap: 2 },
  pasoTitulo: { fontFamily: "Inter_600SemiBold", fontSize: 14.5, letterSpacing: -0.2 },
  pasoTexto: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
  problema: { color: "#EF4444", fontFamily: "Inter_500Medium", fontSize: 13.5, lineHeight: 19, textAlign: "center", marginTop: 18 },
  pie: { paddingHorizontal: 24, gap: 10, paddingTop: 8 },
  botones: { flexDirection: "row" },
});
