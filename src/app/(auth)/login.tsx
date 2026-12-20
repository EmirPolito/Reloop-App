import { useRouter } from "expo-router";

import { conSalida } from "@/components/salidaModulo";
import { TabScene } from "@/components/EscenaModulo";

import { useAuthForm } from "@/features/auth/logica/ProveedorFormularioAuth";
import { IniciarSesionPage } from "@/features/auth/PantallaIniciarSesion";

export default function LoginRoute() {
  const router = useRouter();
  const form = useAuthForm();

  return (
    // Entra y sale como los módulos de la app (ver `TabScene`)
    <TabScene efecto="modulo">
      <IniciarSesionPage
        {...form}
        onNavigateRegister={() => conSalida(() => router.replace("/register"))}
        onNavigateRecovery={() => router.replace("/recovery")}
      />
    </TabScene>
  );
}
