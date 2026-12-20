import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { SheetLegal } from "@/features/legal/components/SheetLegal";
import {
  POLITICA_PRIVACIDAD,
  TERMINOS_CONDICIONES,
} from "@/features/legal/logica/textosLegales";
import { MAX_NOMBRE } from "@/features/perfil/logica/temasPerfil";
import { Text } from "@/components/ui/Texto";
import { useAuth } from "./logica/ProveedorAuth";
import { campoDeError, mensajeDeError } from "./logica/servicioAuth";
import {
  EyeIcon,
  FaceIcon,
  LockFilledIcon,
  MessageIcon,
} from "./components/iconosAuth";
import {
  CampoCristal,
  EnlaceCristal,
  estilosCristal,
  PantallaCristal,
  TINTA_TENUE,
  useFondoOscuro,
  validarPorCampo,
} from "./components/estilosAuth";
import { LeyendaLegal, type DocumentoLegal } from "./components/LeyendaLegal";

export function RegistrarsePage({
  email,
  onChangeEmail,
  password,
  onChangePassword,
  onNavigateLogin,
}: {
  email: string;
  onChangeEmail: (email: string) => void;
  password: string;
  onChangePassword: (password: string) => void;
  onNavigateLogin: () => void;
}) {
  const { signUp } = useAuth();
  const oscuro = useFondoOscuro();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  // Leyenda legal
  const [legal, setLegal] = useState<DocumentoLegal | null>(null);
  const [aceptados, setAceptados] = useState({
    privacidad: false,
    terminos: false,
  });
  const aceptoTodo = aceptados.privacidad && aceptados.terminos;
  // Se activa al intentar registrarse sin aceptar: la casilla se marca en rojo hasta que se acepte
  const [intentoSinAceptar, setIntentoSinAceptar] = useState(false);
  const casillaError = intentoSinAceptar && !aceptoTodo;

  const marcarTodo = () => {
    const valor = !aceptoTodo;
    setAceptados({ privacidad: valor, terminos: valor });
  };

  const aceptar = (documento: DocumentoLegal) =>
    setAceptados((actual) => ({ ...actual, [documento]: true }));

  function handleNameChange(valor: string) {
    if (nameError) setNameError("");
    setName(valor);
  }

  function handleEmailChange(valor: string) {
    if (emailError) setEmailError("");
    onChangeEmail(valor);
  }

  function handlePasswordChange(valor: string) {
    if (passwordError) setPasswordError("");
    onChangePassword(valor);
  }

  async function handleSubmit() {
    const errNombre = !name.trim()
      ? "Ingresa tu nombre"
      : name.trim().length > MAX_NOMBRE
        ? `Máximo ${MAX_NOMBRE} caracteres`
        : "";
    const { emailError: errCorreo, passwordError: errPass } = validarPorCampo(
      email,
      password,
    );
    if (!aceptoTodo) setIntentoSinAceptar(true);
    if (errNombre || errCorreo || errPass || !aceptoTodo) {
      setNameError(errNombre);
      setEmailError(errCorreo);
      setPasswordError(errPass);
      return;
    }

    setNameError("");
    setEmailError("");
    setPasswordError("");
    setLoading(true);
    try {
      await signUp(name, email, password);
    } catch (e) {
      const msg = mensajeDeError(e);
      if (campoDeError(e) === "correo") setEmailError(msg);
      else setPasswordError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PantallaCristal
        titulo="Crea tu cuenta"
        // subtitulo="Compra, intercambia y más dentro de tu campus."
        pie={
          <EnlaceCristal
            prefijo="¿Ya tienes una cuenta?"
            texto="Inicia sesión"
            onPress={onNavigateLogin}
            oscuro={!oscuro}
          />
        }
      >
        <View style={estilosCristal.formulario}>
          <CampoCristal
            icon={<FaceIcon color={TINTA_TENUE} />}
            accessibilityLabel="Nombre"
            value={name}
            onChangeText={handleNameChange}
            placeholder="Tu nombre"
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="next"
            error={nameError}
            onQuitarError={() => setNameError("")}
          />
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
            placeholder="Mínimo 6 caracteres"
            secureTextEntry={!verPassword}
            autoCapitalize="none"
            autoComplete="new-password"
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

        <LeyendaLegal
          marcada={aceptoTodo}
          error={casillaError}
          claro={!oscuro}
          onMarcar={marcarTodo}
          onAbrir={setLegal}
        />

        <PressableScale
          scaleTo={0.97}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
          onPress={handleSubmit}
          style={[
            estilosCristal.boton,
            styles.boton,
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
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </Text>
        </PressableScale>
      </PantallaCristal>

      {/* Los drawers legales van en tema claro, igual que antes en la splash */}
      <SheetLegal
        documento={POLITICA_PRIVACIDAD}
        visible={legal === "privacidad"}
        isDark={false}
        onClose={() => setLegal(null)}
        onAceptar={() => aceptar("privacidad")}
      />
      <SheetLegal
        documento={TERMINOS_CONDICIONES}
        visible={legal === "terminos"}
        isDark={false}
        onClose={() => setLegal(null)}
        onAceptar={() => aceptar("terminos")}
      />
    </>
  );
}

const styles = StyleSheet.create({
  boton: { marginTop: 16 },
});
