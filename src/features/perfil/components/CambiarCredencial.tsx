import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";

import { PressableScale } from "@/components/PressableScale";
import { mensajeDeError } from "@/features/auth/authService";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text, TextInput } from "@/features/shared/Text";
import { isValidEmail, MIN_PASSWORD_LENGTH } from "@/utils/validation";
import { cambiarContrasena, cambiarCorreo } from "../cambiarCredenciales";

export type Credencial = "correo" | "contrasena";

const MINIMO_CONTRASENA = MIN_PASSWORD_LENGTH;

/** Código de error de Firebase, si lo trae */
function codigo(error: unknown): string {
  return (error as { code?: string } | null)?.code ?? "";
}

function mensaje(error: unknown): string {
  const c = codigo(error);
  if (c === "auth/invalid-credential" || c === "auth/wrong-password")
    return "Contraseña actual incorrecta";
  if (c.startsWith("auth/")) return mensajeDeError(error);
  return "No se pudo guardar el cambio. Intenta de nuevo.";
}

/**
 * Modal para cambiar el correo o la contraseña desde los ajustes del perfil. Pide la
 * contraseña actual (Firebase la exige) y el dato nuevo. Mismo estilo que el de eliminar
 * cuenta. El correo cambia hasta que se abre el enlace que llega al correo nuevo.
 */
export function CambiarCredencial({
  tipo,
  onCerrar,
}: {
  /** Qué se cambia; `null` = cerrado */
  tipo: Credencial | null;
  onCerrar: () => void;
}) {
  const { isDark } = useAppTheme();
  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#94A3B8" : "#6B6B70";
  const fondoCampo = isDark ? "#ffffff0f" : "#F4F4F6";
  const [actual, setActual] = useState("");
  const [nuevo, setNuevo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const esCorreo = tipo === "correo";

  // Al cerrarlo se limpia, para que la próxima vez empiece de cero
  const cerrar = () => {
    setActual("");
    setNuevo("");
    setError(null);
    setListo(false);
    onCerrar();
  };

  const guardar = () => {
    if (esCorreo && !isValidEmail(nuevo.trim())) {
      setError("Escribe un correo válido");
      return;
    }
    if (!esCorreo && nuevo.length < MINIMO_CONTRASENA) {
      setError(`La nueva contraseña necesita ${MINIMO_CONTRASENA} caracteres`);
      return;
    }
    if (!actual) {
      setError("Escribe tu contraseña actual");
      return;
    }
    setGuardando(true);
    setError(null);
    (esCorreo ? cambiarCorreo(actual, nuevo) : cambiarContrasena(actual, nuevo))
      .then(() => setListo(true))
      .catch((e) => {
        console.warn("No se pudo cambiar la credencial.", e);
        setError(mensaje(e));
      })
      .finally(() => setGuardando(false));
  };

  const estiloCampo = [
    estilos.campo,
    { color: texto, backgroundColor: fondoCampo },
  ];

  return (
    <Modal
      visible={tipo !== null}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={guardando ? undefined : cerrar}
    >
      <Animated.View
        entering={FadeIn.duration(160)}
        exiting={FadeOut.duration(120)}
        style={estilos.fondo}
      >
        <Pressable
          accessibilityLabel="Cerrar"
          onPress={guardando ? undefined : cerrar}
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
            {listo
              ? esCorreo
                ? "Revisa tu correo"
                : "Contraseña actualizada"
              : esCorreo
                ? "Cambiar correo"
                : "Cambiar contraseña"}
          </Text>
          <Text style={[estilos.mensaje, { color: suave }]}>
            {listo
              ? esCorreo
                ? `Te enviamos un enlace a ${nuevo.trim()}. Ábrelo para confirmar el cambio; después entra con tu correo nuevo.`
                : "Ya puedes usar tu nueva contraseña para entrar."
              : esCorreo
                ? "Te mandaremos un enlace al correo nuevo para confirmarlo."
                : `Usa al menos ${MINIMO_CONTRASENA} caracteres.`}
          </Text>

          {listo ? null : (
            <>
              <TextInput
                accessibilityLabel={
                  esCorreo ? "Correo nuevo" : "Contraseña nueva"
                }
                value={nuevo}
                onChangeText={setNuevo}
                placeholder={esCorreo ? "Correo nuevo" : "Contraseña nueva"}
                placeholderTextColor={suave}
                secureTextEntry={!esCorreo}
                keyboardType={esCorreo ? "email-address" : "default"}
                autoCapitalize="none"
                autoComplete={esCorreo ? "email" : "new-password"}
                textContentType={esCorreo ? "emailAddress" : "newPassword"}
                editable={!guardando}
                style={estiloCampo}
              />
              <TextInput
                accessibilityLabel="Contraseña actual"
                value={actual}
                onChangeText={setActual}
                placeholder="Contraseña actual"
                placeholderTextColor={suave}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                editable={!guardando}
                onSubmitEditing={guardar}
                style={estiloCampo}
              />
              {error ? <Text style={estilos.error}>{error}</Text> : null}
            </>
          )}

          <View style={estilos.botones}>
            {listo ? null : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Cancelar"
                disabled={guardando}
                onPress={cerrar}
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
            )}
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={listo ? "Listo" : "Guardar"}
              disabled={guardando}
              onPress={listo ? cerrar : guardar}
              scaleTo={0.96}
              style={[
                estilos.boton,
                {
                  backgroundColor: isDark ? "#F1F5F9" : "#101010",
                  opacity: guardando ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  estilos.textoBoton,
                  { color: isDark ? "#101010" : "#FFFFFF" },
                ]}
              >
                {listo ? "Listo" : guardando ? "Guardando…" : "Guardar"}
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
