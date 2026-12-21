import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { memo, useCallback } from "react";
import { StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { IconoFavoritoLinea } from "@/components/iconos/iconosApp";
import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { GROSOR_LUPA } from "@/components/ui/PildoraCristal";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { FondoInicio } from "./components/FondoInicio";

/** Separación con el borde de arriba de lo que queda fijo (la usa la búsqueda) */
export const MARGEN_FIJO = 8;
/** El logo de siempre (el de Verificar correo): letras blancas que se tiñen según el tema */
const LOGO = require("@/assets/images/auth/logo.png");
const LADO_BOTON = 44;
/** Un poco más chico que el lugar de la lupa */
const LADO_AVATAR = 38;
/** Alto de la fila del logo, la lupa, el corazón y el avatar (sin la barra de estado) */
export const ALTO_CABECERA = 76;
/** Aire de más debajo de la fila: la deja un poco arriba del centro */
const AIRE_ABAJO = 12;
/** Lo que el azul sigue por detrás de las esquinas redondeadas de la hoja */
export const RADIO_HOJA = 28;

/**
 * Arriba del inicio, siempre a la vista: el logo a la izquierda y, a la derecha, la lupa (abre
 * la búsqueda), el corazón (abre favoritos) y el avatar (abre el perfil). Las
 * notificaciones están en el nav. Es lo único con fondo azul: el contenido va debajo, en su hoja.
 */
export const CabeceraInicio = memo(function CabeceraInicio({
  reloj,
  rapidez,
  arriba,
}: {
  /** El del polvo del fondo */
  reloj: SharedValue<number>;
  rapidez: SharedValue<number>;
  /** Alto de la barra de estado */
  arriba: number;
}) {
  const { isDark } = useAppTheme();
  // La hora va en blanco, sobre el azul
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );
  const { openSearch, navigate } = useNavegacion();
  const { uid } = useSessionUser();
  const { profile } = useProfile();

  return (
    <View
      style={[
        styles.cabecera,
        {
          paddingTop: arriba,
          paddingBottom: RADIO_HOJA,
          height: arriba + ALTO_CABECERA + RADIO_HOJA,
        },
      ]}
    >
      <FondoInicio reloj={reloj} rapidez={rapidez} />
      <View style={styles.barra}>
        <Image
          accessibilityLabel="Logo de ReLoop"
          source={LOGO}
          contentFit="contain"
          tintColor="#FFFFFF"
          transition={0}
          style={styles.logo}
        />
        <View style={styles.derecha}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Buscar"
            onPress={openSearch}
            scaleTo={0.9}
            hitSlop={6}
            style={styles.boton}
          >
            <IconoBusqueda
              size={26}
              color="#FFFFFF"
              grosorExtra={GROSOR_LUPA}
            />
          </PressableScale>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Favoritos"
            onPress={() => navigate("favorites")}
            scaleTo={0.9}
            hitSlop={6}
            style={[styles.boton, styles.favoritos]}
          >
            <IconoFavoritoLinea size={26} color="#FFFFFF" />
          </PressableScale>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Mi perfil"
            onPress={() => navigate("profile")}
            scaleTo={0.9}
            hitSlop={6}
          >
            <AvatarVendedor
              ownerId={uid}
              fallbackName={profile.name}
              size={LADO_AVATAR}
              // Es azul: sobre el azul del header no se distingue
              sinInsignia
            />
          </PressableScale>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Fija arriba, de orilla a orilla, detrás de la hoja con la lista
  cabecera: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    // Recorta el polvo a su propio alto
    overflow: "hidden",
  },
  barra: {
    flex: 1,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingBottom: AIRE_ABAJO,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // Proporción del PNG del logo (con su aire alrededor)
  logo: { width: 76, height: 38, marginLeft: -4 },
  derecha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  // Un poco hacia la lupa, sin mover los otros dos
  favoritos: { left: -4 },
  boton: {
    width: LADO_BOTON,
    height: LADO_BOTON,
    borderRadius: LADO_BOTON / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
