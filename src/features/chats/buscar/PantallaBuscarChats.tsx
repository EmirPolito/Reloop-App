import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { conSalida } from "@/components/salidaModulo";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { BuscadorBlanco } from "@/components/ui/BuscadorBlanco";
import { useBuscarPersonas } from "@/features/busqueda/hooks/useBuscarPersonas";
import { useBusquedasRecientes } from "@/features/busqueda/hooks/useBusquedasRecientes";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { normalizarNombre } from "@/features/perfil/logica/nombreUsuario";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAbrirChat } from "../hooks/useAbrirChat";
import { BarraBuscar } from "./1-barra";
import { PREFIJO_TEXTO, RecientesBuscar } from "./2-recientes";
import { ResultadosBuscar } from "./3-resultados";

/**
 * Buscar a alguien para escribirle: volver, el título y el buscador (por nombre o @usuario).
 * Lo que se busca se queda en "Búsquedas recientes" (al pulsar Buscar en el teclado o al
 * volver con algo escrito), igual que las personas cuyo chat se abre desde aquí. Solo se
 * quitan con su X, que las vuelve polvo como las recientes del inicio. Las filas van sueltas
 * sobre el fondo, sin tarjeta.
 */
export function PantallaBuscarChats() {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const { uid: yo } = useSessionUser();
  const { back } = useNavegacion();
  const openChat = useAbrirChat();
  const [busqueda, setBusqueda] = useState("");
  const { recientes, agregar, quitar } = useBusquedasRecientes("chats");

  // Con o sin "@" se busca igual: por usuario y por nombre
  const termino = normalizarNombre(busqueda.trim().replace(/^@/, ""));
  const escribiendo = termino !== "";
  // Sin texto no se consulta: al entrar no hay trabajo de más durante la animación
  const resultado = useBuscarPersonas(termino, escribiendo);

  const encontrados =
    resultado.estado === "listo"
      ? resultado.usuarios.filter((u) => u.uid !== yo).map((u) => u.uid)
      : [];

  const guardarTexto = () => {
    if (busqueda.trim()) agregar(PREFIJO_TEXTO + busqueda.trim());
  };

  const escribir = (uid: string, nombre: string) => {
    guardarTexto();
    agregar(uid);
    void openChat({ id: uid, name: nombre });
  };

  const salir = () => {
    guardarTexto();
    conSalida(back);
  };

  const texto = isDark ? "#F1F5F9" : "#101010";
  const gris = isDark ? "#94A3B8" : "#828690";

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top + 8 }]}>
      <BarraBuscar texto={texto} onVolver={salir} />

      <BuscadorBlanco
        value={busqueda}
        onChangeText={setBusqueda}
        onSubmitEditing={guardarTexto}
        placeholder="Busca a alguna persona"
        accessibilityLabel="Buscar a quién escribirle"
        autoFocus
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: 20,
          paddingBottom: insets.bottom + 40,
        }}
      >
        {!escribiendo ? (
          <RecientesBuscar
            recientes={recientes}
            texto={texto}
            gris={gris}
            isDark={isDark}
            onBuscar={setBusqueda}
            onEscribir={escribir}
            onQuitar={quitar}
          />
        ) : (
          <ResultadosBuscar
            encontrados={encontrados}
            estado={resultado.estado}
            texto={texto}
            gris={gris}
            onEscribir={escribir}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
});
