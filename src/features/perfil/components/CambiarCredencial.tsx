import { useBottomSheetAwareHandlers } from "heroui-native";
import { useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { mensajeDeError } from "@/features/auth/logica/servicioAuth";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text, TextInput } from "@/components/ui/Texto";
import { isValidEmail, MIN_PASSWORD_LENGTH } from "@/utils/validaciones";
import { cambiarContrasena, cambiarCorreo } from "../logica/cambiarCredenciales";
import { HOST_SESION, SheetEditar } from "../editar/SheetEditar";
import { ANCHO_SHEET_AJUSTES } from "./SheetUniversidad";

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
 * Drawer para cambiar el correo o la contraseña desde los ajustes del perfil (el mismo que el
 * de universidad: sube desde abajo, mismo ancho, y sube sobre el teclado al tocar un campo).
 * Pide la contraseña actual (Firebase la exige) y el dato nuevo. El correo cambia hasta que se
 * abre el enlace que llega al correo nuevo.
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
  const [actual, setActual] = useState("");
  const [nuevo, setNuevo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  // El último tipo abierto: mientras el drawer baja, su contenido no cambia
  const [mostrado, setMostrado] = useState<Credencial>(tipo ?? "correo");
  if (tipo !== null && tipo !== mostrado) setMostrado(tipo);
  const esCorreo = mostrado === "correo";

  // Se limpia cuando ya bajó, para que la próxima vez empiece de cero
  const limpiar = () => {
    setActual("");
    setNuevo("");
    setError(null);
    setListo(false);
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
    Keyboard.dismiss();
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

  return (
    <SheetEditar
      visible={tipo !== null}
      titulo={
        listo
          ? esCorreo
            ? "Revisa tu correo"
            : "Contraseña actualizada"
          : esCorreo
            ? "Cambiar correo"
            : "Cambiar contraseña"
      }
      isDark={isDark}
      onClose={onCerrar}
      onCerrado={limpiar}
      // Mientras guarda no se puede cerrar
      bloqueado={guardando}
      hostName={HOST_SESION}
      anchoMaximo={ANCHO_SHEET_AJUSTES}
    >
      <Formulario
        isDark={isDark}
        esCorreo={esCorreo}
        actual={actual}
        nuevo={nuevo}
        onActual={setActual}
        onNuevo={setNuevo}
        guardando={guardando}
        error={error}
        listo={listo}
        onGuardar={guardar}
        onCerrar={onCerrar}
      />
    </SheetEditar>
  );
}

/**
 * El contenido va en su propio componente, dibujado dentro del drawer: así los campos le avisan
 * al tocarlos y el drawer sube sobre el teclado (igual que el buscador de universidad).
 */
function Formulario({
  isDark,
  esCorreo,
  actual,
  nuevo,
  onActual,
  onNuevo,
  guardando,
  error,
  listo,
  onGuardar,
  onCerrar,
}: {
  isDark: boolean;
  esCorreo: boolean;
  actual: string;
  nuevo: string;
  onActual: (texto: string) => void;
  onNuevo: (texto: string) => void;
  guardando: boolean;
  error: string | null;
  listo: boolean;
  onGuardar: () => void;
  onCerrar: () => void;
}) {
  const tecladoNuevo = useBottomSheetAwareHandlers();
  const tecladoActual = useBottomSheetAwareHandlers();
  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#94A3B8" : "#6B6B70";
  const fondoCampo = isDark ? "#ffffff0f" : "#F4F4F6";
  const estiloCampo = [
    estilos.campo,
    { color: texto, backgroundColor: fondoCampo },
  ];

  return (
    <View
      // Tocar cualquier parte que no sea un campo o botón baja el teclado
      onStartShouldSetResponder={() => true}
      onResponderRelease={() => Keyboard.dismiss()}
      style={estilos.cuerpo}
    >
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
            accessibilityLabel={esCorreo ? "Correo nuevo" : "Contraseña nueva"}
            value={nuevo}
            onChangeText={onNuevo}
            placeholder={esCorreo ? "Correo nuevo" : "Contraseña nueva"}
            placeholderTextColor={suave}
            secureTextEntry={!esCorreo}
            keyboardType={esCorreo ? "email-address" : "default"}
            autoCapitalize="none"
            autoComplete={esCorreo ? "email" : "new-password"}
            textContentType={esCorreo ? "emailAddress" : "newPassword"}
            editable={!guardando}
            {...tecladoNuevo}
            style={estiloCampo}
          />
          <TextInput
            accessibilityLabel="Contraseña actual"
            value={actual}
            onChangeText={onActual}
            placeholder="Contraseña actual"
            placeholderTextColor={suave}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            editable={!guardando}
            onSubmitEditing={onGuardar}
            {...tecladoActual}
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
            onPress={onCerrar}
            scaleTo={0.96}
            style={[
              estilos.boton,
              { backgroundColor: isDark ? "#ffffff14" : "#F1F1F3" },
            ]}
          >
            <Text style={[estilos.textoBoton, { color: texto }]}>Cancelar</Text>
          </PressableScale>
        )}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={listo ? "Listo" : "Guardar"}
          disabled={guardando}
          onPress={listo ? onCerrar : onGuardar}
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
    </View>
  );
}

const estilos = StyleSheet.create({
  // Mismo margen a los lados que el drawer de universidad
  cuerpo: { paddingHorizontal: 26, paddingTop: 4, gap: 8 },
  mensaje: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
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
