import { Tabs } from "expo-router/js-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { APP_BACKGROUND } from "@/constants/iconos";
import { coloresInicio } from "@/features/home/estilos";

export default function TabsLayout() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  // Favoritos y chats van en el blanco del inicio (en oscuro, el fondo de la app)
  const blanco = isDark ? "transparent" : coloresInicio(false).fondo;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? APP_BACKGROUND.dark : APP_BACKGROUND.light,
        },
      ]}
    >
      <View style={styles.inner}>
        <Tabs
          // La barra de navegación es una sola para toda la app (BarraNavegacion, en el
          // layout de (app)): las pestañas no dibujan la suya
          tabBar={() => null}
          screenOptions={{
            headerShown: false,
            // Cada pestaña deja libre el espacio de la barra de estado...
            sceneStyle: {
              backgroundColor: "transparent",
              paddingTop: insets.top,
            },
            freezeOnBlur: true,
          }}
        >
          {/* El inicio también llega hasta arriba: su buscador flota con neblina detrás de la hora */}
          <Tabs.Screen
            name="index"
            options={{ sceneStyle: { backgroundColor: "transparent" } }}
          />
          {/* Favoritos y crear también: su encabezado flota con neblina detrás de la hora */}
          <Tabs.Screen
            name="favorites"
            options={{ sceneStyle: { backgroundColor: blanco } }}
          />
          <Tabs.Screen
            name="create"
            options={{ sceneStyle: { backgroundColor: "transparent" } }}
          />
          <Tabs.Screen
            name="chats"
            options={{
              sceneStyle: { backgroundColor: blanco, paddingTop: insets.top },
            }}
          />
          {/* ...salvo Perfil: su portada llega hasta arriba, detrás de la hora */}
          <Tabs.Screen
            name="profile"
            options={{ sceneStyle: { backgroundColor: "transparent" } }}
          />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1 },
});
