import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";

export const COLOR_MARCA = "#1C77FF";
export const COLOR_DISPONIBLE = "#22C55E";
/** El naranja de los encuentros (el mismo de la bandera del mapa) */
export const COLOR_ENCUENTRO = "#F59E0B";

/** Aire entre las tarjetas y los bordes de la pantalla */
export const MARGEN_TARJETA = 14;

/** El color del icono de cada dato; los demás van del color del texto */
export const COLOR_DATO = { tiempo: "#3B82F6", distancia: "#F0883E" } as const;

/** Distancia de las tarjetas al borde de abajo: cerca, pero sin pegarse */
export function margenBajoTarjeta(insetInferior: number): number {
  return Math.max(insetInferior - 14, MARGEN_TARJETA);
}

/** Colores sólidos del mapa: sobre un mapa el cristal translúcido no se lee bien */
export function coloresMapa(isDark: boolean) {
  return isDark
    ? {
        tarjeta: "#16181D",
        borde: "rgba(255,255,255,0.09)",
        texto: "#F1F5F9",
        suave: "#9AA3B2",
        relleno: "rgba(255,255,255,0.07)",
        fondo: "#0E0F12",
        dato: "rgba(255,255,255,0.07)",
      }
    : {
        tarjeta: "#FFFFFF",
        borde: "rgba(0,0,0,0.07)",
        texto: "#101010",
        suave: "#6B6B70",
        relleno: "rgba(0,0,0,0.045)",
        fondo: "#F6F6F8",
        dato: "#F3F4F6",
      };
}

type NombreIcono = ComponentProps<typeof Ionicons>["name"];

/** Botón redondo discreto que flota sobre el mapa */
export function BotonRedondo({
  etiqueta,
  onPress,
  isDark,
  children,
}: {
  etiqueta: string;
  onPress: () => void;
  isDark: boolean;
  children: ReactNode;
}) {
  const colores = coloresMapa(isDark);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      scaleTo={0.92}
      style={[
        estilos.redondo,
        { backgroundColor: colores.tarjeta, borderColor: colores.borde },
      ]}
    >
      {children}
    </PressableScale>
  );
}

/** Botón de acción de las tarjetas: relleno (principal) o suave (secundario) */
export function BotonAccion({
  texto,
  onPress,
  isDark,
  variante = "principal",
  cargando = false,
  deshabilitado = false,
  icono,
}: {
  texto: string;
  onPress: () => void;
  isDark: boolean;
  variante?: "principal" | "suave";
  cargando?: boolean;
  deshabilitado?: boolean;
  icono?: NombreIcono;
}) {
  const colores = coloresMapa(isDark);
  const principal = variante === "principal";
  const fondo = principal ? (isDark ? "#FFFFFF" : "#17181B") : colores.relleno;
  const letra = principal ? (isDark ? "#101010" : "#FFFFFF") : colores.texto;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityState={{ disabled: deshabilitado || cargando, busy: cargando }}
      disabled={deshabilitado || cargando}
      onPress={onPress}
      scaleTo={0.97}
      style={[
        estilos.accion,
        { backgroundColor: fondo, opacity: deshabilitado ? 0.45 : 1 },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={letra} />
      ) : (
        <View style={estilos.accionContenido}>
          {icono ? <Ionicons name={icono} size={17} color={letra} /> : null}
          <Text numberOfLines={1} style={[estilos.accionTexto, { color: letra }]}>{texto}</Text>
        </View>
      )}
    </PressableScale>
  );
}

/** El nombre de alguien, con su insignia si tiene Premium */
export function NombreConInsignia({
  nombre,
  premium,
  isDark,
}: {
  nombre: string;
  premium: boolean;
  isDark: boolean;
}) {
  return (
    <View style={estilos.filaNombre}>
      <Text numberOfLines={1} style={[estilos.nombre, { color: coloresMapa(isDark).texto }]}>
        {nombre}
      </Text>
      {premium ? <PremiumBadge size={18} variant="static" /> : null}
    </View>
  );
}

/** Recuadro gris con icono, valor y etiqueta */
export function Dato({
  icono: Icono,
  color,
  tamano = 17,
  valor,
  etiqueta,
  isDark,
}: {
  icono: ComponentType<{ color: string; size?: number }>;
  /** El del icono */
  color: string;
  tamano?: number;
  valor: string;
  etiqueta: string;
  isDark: boolean;
}) {
  const colores = coloresMapa(isDark);
  return (
    <View style={[estilos.dato, { backgroundColor: colores.dato }]}>
      <View style={estilos.datoIcono}>
        <Icono color={color} size={tamano} />
      </View>
      <Text numberOfLines={1} style={[estilos.datoValor, { color: colores.texto }]}>{valor}</Text>
      <Text numberOfLines={1} style={[estilos.datoEtiqueta, { color: colores.suave }]}>{etiqueta}</Text>
    </View>
  );
}

/** Tarjeta sólida con borde fino y sombra apenas visible */
export function TarjetaMapa({
  isDark,
  children,
}: {
  isDark: boolean;
  children: ReactNode;
}) {
  const colores = coloresMapa(isDark);
  return (
    <View
      style={[
        estilos.tarjeta,
        { backgroundColor: colores.tarjeta, borderColor: colores.borde },
      ]}
    >
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  redondo: {
    width: 49,
    height: 49,
    borderRadius: 24.5,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },
  accion: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  accionContenido: { flexDirection: "row", alignItems: "center", gap: 8 },
  accionTexto: { fontFamily: "Inter_600SemiBold", fontSize: 14, letterSpacing: -0.2 },
  filaNombre: { flexDirection: "row", alignItems: "center", gap: 4 },
  nombre: { flexShrink: 1, fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.3 },
  dato: { flex: 1, alignItems: "center", borderRadius: 15, paddingVertical: 9, paddingHorizontal: 4 },
  // Del mismo alto aunque un icono sea más grande: los textos quedan alineados
  datoIcono: { height: 21, justifyContent: "center" },
  datoValor: { fontFamily: "Inter_600SemiBold", fontSize: 12.5, letterSpacing: -0.2, marginTop: 5 },
  datoEtiqueta: { fontFamily: "Inter_400Regular", fontSize: 10.5 },
  tarjeta: {
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
  },
});
