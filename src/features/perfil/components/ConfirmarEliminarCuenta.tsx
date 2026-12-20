import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { mensajeDeError } from "@/features/auth/logica/servicioAuth";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text, TextInput } from "@/components/ui/Texto";
import { eliminarCuenta } from "../logica/eliminarCuenta";

/** Código de error de Firebase, si lo trae */
function codigo(error: unknown): string {
  return (error as { code?: string } | null)?.code ?? "";
}

/**
 * Modal para eliminar la cuenta: advierte que no se puede deshacer y pide la contraseña
 * (Firebase la exige para borrar una cuenta). Mismo estilo que el de cerrar sesión.
 * Al terminar, la sesión se cierra sola y la app vuelve a Iniciar sesión.
 */
export function ConfirmarEliminarCuenta({
  visible,
  onCancelar,
}: {
  visible: boolean;
  onCancelar: () => void;
}) {
  const { isDark } = useAppTheme();
  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#94A3B8" : "#6B6B70";
  const [contrasena, setContrasena] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Al cerrarlo se limpia, para que la próxima vez empiece de cero
  const cancelar = () => {
    setContrasena("");
    setError(null);
    onCancelar();
  };

  const confirmar = () => {
    if (!contrasena) {
      setError("Escribe tu contraseña");
      return;
    }
    setEliminando(true);
    setError(null);
    eliminarCuenta(contrasena).catch((e) => {
      console.warn("No se pudo eliminar la cuenta.", e);
      const c = codigo(e);
      setError(
        c === "auth/invalid-credential" || c === "auth/wrong-password"
          ? "Contraseña incorrecta"
          : c.startsWith("auth/")
            ? mensajeDeError(e)
            : "No se pudo eliminar la cuenta. Intenta de nuevo.",
      );
      setEliminando(false);
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={eliminando ? undefined : cancelar}
    >
      <Animated.View
        entering={FadeIn.duration(160)}
        exiting={FadeOut.duration(120)}
        style={estilos.fondo}
      >
        <Pressable
          accessibilityLabel="Cerrar"
          onPress={eliminando ? undefined : cancelar}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          entering={ZoomIn.duration(180)}
          style={[
            estilos.tarjeta,
            { backgroundColor: isDark ? "#1C202B" : "#FFFFFF" },
          ]}
        >
          <Text style={[estilos.titulo, { color: texto }]}>
            ¿Eliminar tu cuenta?
          </Text>
          <Text style={[estilos.mensaje, { color: suave }]}>
            Se borrarán tu perfil y tus publicaciones. No se puede deshacer.
          </Text>
          <TextInput
            accessibilityLabel="Contraseña"
            value={contrasena}
            onChangeText={setContrasena}
            placeholder="Tu contraseña"
            placeholderTextColor={suave}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            editable={!eliminando}
            onSubmitEditing={confirmar}
            style={[
              estilos.campo,
              {
                color: texto,
                backgroundColor: isDark ? "#ffffff0f" : "#F4F4F6",
                borderColor: error ? "#F20000" : "transparent",
              },
            ]}
          />
          {error ? <Text style={estilos.error}>{error}</Text> : null}
          <View style={estilos.botones}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
              disabled={eliminando}
              onPress={cancelar}
              scaleTo={0.96}
              style={[
                estilos.boton,
                { backgroundColor: isDark ? "#ffffff14" : "#F1F1F3" },
              ]}
            >
              <Text style={[estilos.textoBoton, { color: texto }]}>
                Cancelar
              </Text>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Eliminar cuenta"
              disabled={eliminando}
              onPress={confirmar}
              scaleTo={0.96}
              style={[
                estilos.boton,
                { backgroundColor: "#F20000", opacity: eliminando ? 0.6 : 1 },
              ]}
            >
              <Text style={[estilos.textoBoton, { color: "#FFFFFF" }]}>
                {eliminando ? "Eliminando…" : "Eliminar"}
              </Text>
            </PressableScale>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  tarjeta: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 28,
    padding: 22,
    gap: 8,
  },
  titulo: { fontFamily: "Inter_600SemiBold", fontSize: 18 },
  mensaje: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  campo: {
    height: 46,
    marginTop: 6,
    paddingHorizontal: 16,
    borderRadius: 23,
    borderWidth: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
  },
  error: {
    fontFamily: "Inter_400Regular",
    fontSize: 12.5,
    color: "#F20000",
    paddingHorizontal: 6,
  },
  botones: { flexDirection: "row", gap: 10, marginTop: 14 },
  boton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  textoBoton: { fontFamily: "Inter_600SemiBold", fontSize: 14.5 },
});
