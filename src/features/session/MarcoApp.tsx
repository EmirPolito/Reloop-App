import { StatusBar } from "expo-status-bar";
import type { PropsWithChildren } from "react";
import { View } from "react-native";

import { useAuth } from "@/features/auth/logica/ProveedorAuth";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { APP_BACKGROUND } from "@/constants/iconos";

/** Fondo neutral, barra de estado transparente y contenedor base de la app. */
export function AppFrame({ children }: PropsWithChildren) {
  const { isDark, styles } = useAppTheme();
  const { status } = useAuth();
  const isDarkTheme = status === "authenticated" && isDark;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: isDark ? APP_BACKGROUND.dark : APP_BACKGROUND.light },
      ]}
    >
      <StatusBar style={isDarkTheme ? "light" : "dark"} />
      <View style={styles.appContainer}>{children}</View>
    </View>
  );
}
