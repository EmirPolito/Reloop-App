import { useRouter } from "expo-router";

import { conSalida } from "@/components/salidaModulo";
import { TabScene } from "@/components/EscenaModulo";

import { useAuthForm } from "@/features/auth/logica/ProveedorFormularioAuth";
import { RegistrarsePage } from "@/features/auth/PantallaRegistro";

export default function RegisterRoute() {
  const router = useRouter();
  const form = useAuthForm();

  return (
    // Entra y sale como los módulos de la app (ver `TabScene`)
    <TabScene efecto="modulo">
      <RegistrarsePage
        {...form}
        onNavigateLogin={() => conSalida(() => router.replace("/login"))}
      />
    </TabScene>
  );
}
