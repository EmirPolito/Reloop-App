import { useRouter } from "expo-router";

import { useAuthForm } from "@/features/auth/logica/ProveedorFormularioAuth";
import { RecuperacionPage } from "@/features/auth/PantallaRecuperarContrasena";

export default function RecoveryRoute() {
  const router = useRouter();
  const { email, onChangeEmail } = useAuthForm();

  return (
    <RecuperacionPage
      email={email}
      onChangeEmail={onChangeEmail}
      onNavigateLogin={() => router.replace("/login")}
    />
  );
}
