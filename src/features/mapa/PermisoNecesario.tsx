import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { BotonCircularAtras } from "./components/BotonAtras";
import { BotonAccion, coloresMapa } from "./components/piezasMapa";
import { useMapa, useMapaAcciones } from "./logica/ProveedorMapa";

/**
 * La persona ya aceptó aparecer en el mapa, pero el teléfono no deja usar la ubicación (la
 * negó o la quitó en Ajustes, o el GPS está apagado): sin permiso no hay mapa.
 */
export function PermisoNecesario({ onSalir }: { onSalir: () => void }) {
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const insets = useSafeAreaInsets();
  const { permiso, serviciosActivos } = useMapa();
  const { pedirPermiso, abrirAjustes } = useMapaAcciones();
  const [cargando, setCargando] = useState(false);

  const bloqueado = permiso === "bloqueado";
  const sinGps = permiso === "concedido" && !serviciosActivos;

  return (
    <View style={[estilos.pantalla, { backgroundColor: colores.fondo, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <View style={estilos.atras}>
        <BotonCircularAtras isDark={isDark} onPress={onSalir} />
      </View>
      <View style={estilos.centro}>
        <View style={[estilos.icono, { backgroundColor: colores.relleno }]}>
          <Ionicons name="location-outline" size={40} color={colores.texto} />
        </View>
        <Text style={[estilos.titulo, { color: colores.texto }]}>
          {sinGps ? "Enciende la ubicación" : "Necesitamos tu ubicación"}
        </Text>
        <Text style={[estilos.texto, { color: colores.suave }]}>
          {sinGps
            ? "La ubicación de tu teléfono está apagada. Enciéndela para ver el mapa del campus."
            : bloqueado
              ? "ReLoop no tiene permiso para usar tu ubicación. Actívalo en los Ajustes del teléfono para ver el mapa."
              : "Para mostrar el mapa del campus, ReLoop necesita permiso para usar tu ubicación mientras la app está abierta."}
        </Text>
      </View>
      <View style={estilos.botones}>
        {bloqueado || sinGps ? (
          <BotonAccion texto="Abrir Ajustes" onPress={abrirAjustes} isDark={isDark} />
        ) : (
          <BotonAccion
            texto="Permitir ubicación"
            cargando={cargando}
            isDark={isDark}
            onPress={async () => {
              setCargando(true);
              try {
                await pedirPermiso();
              } finally {
                setCargando(false);
              }
            }}
          />
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, paddingHorizontal: 24 },
  atras: { alignSelf: "flex-start" },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  icono: { width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  titulo: { fontFamily: "Inter_800ExtraBold", fontSize: 24, letterSpacing: -0.6, textAlign: "center" },
  texto: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, textAlign: "center", maxWidth: 320 },
  botones: { flexDirection: "row" },
});
