import { View } from "react-native";

import { TabScene } from "@/components/EscenaModulo";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { coloresInicio } from "@/features/home/estilos";
import { PantallaNotificaciones } from "@/features/notificaciones/PantallaNotificaciones";

export default function NotificacionesRoute() {
  const { isDark } = useAppTheme();
  return (
    // En el blanco del inicio, como favoritos y chats (en oscuro, el fondo de la app)
    <View
      style={{
        flex: 1,
        backgroundColor: isDark ? "transparent" : coloresInicio(false).fondo,
      }}
    >
      <TabScene efecto="modulo">
        <PantallaNotificaciones />
      </TabScene>
    </View>
  );
}
