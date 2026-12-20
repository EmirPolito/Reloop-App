import { Stack, useSegments } from "expo-router";
import { View } from "react-native";

import { AuthFormProvider } from "@/features/auth/logica/ProveedorFormularioAuth";
import { useAuth } from "@/features/auth/logica/ProveedorAuth";
import { FondoCristal } from "@/features/auth/components/estilosAuth";
import { STACK_SCREEN_OPTIONS } from "@/features/navigation/logica/opcionesPila";

export const unstable_settings = { anchor: "login" };

/** Sin cuenta: acceso, registro y recuperación. Con cuenta sin verificar: solo la verificación. */
export default function AuthLayout() {
  const { status } = useAuth();
  // El fondo de Iniciar sesión y Registrarse va detrás de la pila (ver `FondoCristal`).
  // Recuperar contraseña lo tapa con su propio fondo; Verificar correo no lo necesita
  const segmentos = useSegments();
  const conFondo = segmentos[segmentos.length - 1] !== "verify";

  return (
    <AuthFormProvider>
      <View style={{ flex: 1 }}>
        {conFondo ? <FondoCristal /> : null}
        <Stack screenOptions={STACK_SCREEN_OPTIONS}>
          <Stack.Protected
            guard={status === "unauthenticated"}
            redirectTo="/verify"
          >
            {/* Sin la animación de la pila: entran y salen como los módulos (TabScene) */}
            <Stack.Screen name="login" options={{ animation: "none" }} />
            <Stack.Screen name="register" options={{ animation: "none" }} />
            <Stack.Screen name="recovery" />
          </Stack.Protected>
          {/* Al cerrar sesión desde la verificación ("¿Te equivocaste de correo?") se vuelve
            a Registrarse, para crear la cuenta con el correo correcto */}
          <Stack.Protected
            guard={status === "unverified"}
            redirectTo="/register"
          >
            <Stack.Screen name="verify" />
          </Stack.Protected>
        </Stack>
      </View>
    </AuthFormProvider>
  );
}
