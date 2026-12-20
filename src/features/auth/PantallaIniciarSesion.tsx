import { useState } from "react";
import { Pressable, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { useAuth } from "./logica/ProveedorAuth";
import { campoDeError, mensajeDeError } from "./logica/servicioAuth";
import { EyeIcon, LockFilledIcon, MessageIcon } from "./components/iconosAuth";
import {
  CampoCristal,
  EnlaceCristal,
  estilosCristal,
  PantallaCristal,
  TINTA_TENUE,
  useFondoOscuro,
  validarPorCampo,
} from "./components/estilosAuth";

export function IniciarSesionPage({
  email,
  onChangeEmail,
  password,
  onChangePassword,
  onNavigateRegister,
  onNavigateRecovery,
}: {
  email: string;
  onChangeEmail: (email: string) => void;
  password: string;
  onChangePassword: (password: string) => void;
  onNavigateRegister: () => void;
  onNavigateRecovery: () => void;
}) {
  const { signIn } = useAuth();
  const oscuro = useFondoOscuro();

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  function handleEmailChange(valor: string) {
    if (emailError) setEmailError("");
    onChangeEmail(valor);
  }

  function handlePasswordChange(valor: string) {
    if (passwordError) setPasswordError("");
    onChangePassword(valor);
  }

  async function handleSubmit() {
    const { emailError: errCorreo, passwordError: errPass } = validarPorCampo(
      email,
      password,
    );
    if (errCorreo || errPass) {
      setEmailError(errCorreo);
      setPasswordError(errPass);
      return;
    }

    setEmailError("");
    setPasswordError("");
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e) {
      const msg = mensajeDeError(e);
      if (campoDeError(e) === "correo") setEmailError(msg);
      else setPasswordError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PantallaCristal
      titulo="Bienvenido de nuevo"
      // subtitulo="Todo lo que buscas en un solo lugar."
      pie={
        <>
          <EnlaceCristal
            texto="¿Olvidaste tu contraseña?"
            onPress={onNavigateRecovery}
            oscuro={!oscuro}
          />
          <EnlaceCristal
            prefijo="¿No tienes una cuenta?"
            texto="Regístrate"
            onPress={onNavigateRegister}
            oscuro={!oscuro}
          />
        </>
      }
    >
      <View style={estilosCristal.formulario}>
        <CampoCristal
          icon={<MessageIcon color={TINTA_TENUE} />}
          accessibilityLabel="Correo electrónico"
          value={email}
          onChangeText={handleEmailChange}
          placeholder="Correo electrónico"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="next"
          error={emailError}
          onQuitarError={() => setEmailError("")}
        />
        <CampoCristal
          icon={<LockFilledIcon color={TINTA_TENUE} />}
          accessibilityLabel="Contraseña"
          value={password}
          onChangeText={handlePasswordChange}
          placeholder="Contraseña"
          secureTextEntry={!verPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          error={passwordError}
          onQuitarError={() => setPasswordError("")}
          accion={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                verPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              onPress={() => setVerPassword((actual) => !actual)}
              hitSlop={12}
            >
              <EyeIcon off={verPassword} color={TINTA_TENUE} />
            </Pressable>
          }
        />
      </View>

      <PressableScale
        scaleTo={0.97}
        disabled={loading}
        accessibilityRole="button"
        accessibilityState={{ disabled: loading }}
        onPress={handleSubmit}
        style={[
          estilosCristal.boton,
          // En modo oscuro el botón es blanco para resaltar sobre el negro
          oscuro && estilosCristal.botonSecundario,
          loading && estilosCristal.botonDeshabilitado,
        ]}
      >
        <Text
          style={[
            estilosCristal.botonTexto,
            oscuro && estilosCristal.botonSecundarioTexto,
          ]}
        >
          {loading ? "Entrando..." : "Continuar"}
        </Text>
      </PressableScale>
    </PantallaCristal>
  );
}
