import { Image } from "expo-image";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { IconoFavoritoLinea } from "@/components/iconos/iconosApp";
import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { GROSOR_LUPA } from "@/components/ui/PildoraCristal";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { coloresInicio } from "./estilos";

/** Separación con el borde de arriba de lo que queda fijo (la usa la búsqueda) */
export const MARGEN_FIJO = 8;
/** El logo de siempre (el de Verificar correo): letras blancas que se tiñen según el tema */
const LOGO = require("@/assets/images/auth/logo.png");
const LADO_BOTON = 44;
/** Un poco más chico que el lugar de la lupa */
const LADO_AVATAR = 38;
/** Alto de la fila del logo, la lupa, el corazón y el avatar (sin la barra de estado) */
export const ALTO_CABECERA = 56;
/** Scroll en el que termina la transición del header */
const TRAMO = 60;
/** Tamaño del logo y de los botones de la derecha ya con scroll */
const ESCALA_LOGO = 0.84;
const ESCALA_DERECHA = 0.9;

/**
 * Arriba del inicio, siempre a la vista: el logo a la izquierda y, a la derecha, la lupa (abre
 * la búsqueda), el corazón (abre favoritos) y el avatar (abre el perfil). Las notificaciones están en el nav. El contenido
 * pasa por debajo. Al hacer scroll, el logo y los botones se achican un poco;
 * sigue al dedo (no se dispara con una animación aparte), así no hay saltos ni parpadeos.
 */
export const CabeceraInicio = memo(function CabeceraInicio({
  scrollY,
  arriba,
}: {
  scrollY: SharedValue<number>;
  /** Alto de la barra de estado */
  arriba: number;
}) {
  const { isDark } = useAppTheme();
  const c = coloresInicio(isDark);
  const avance = (y: number) => {
    "worklet";
    return interpolate(y, [0, TRAMO], [0, 1], Extrapolation.CLAMP);
  };
  const estiloLogo = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - ESCALA_LOGO) * avance(scrollY.get()) }],
  }));
  const estiloDerecha = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - ESCALA_DERECHA) * avance(scrollY.get()) }],
  }));
  const { openSearch, navigate } = useNavegacion();
  const { uid } = useSessionUser();
  const { profile } = useProfile();

  return (
    <View
      style={[
        styles.cabecera,
        { paddingTop: arriba, height: arriba + ALTO_CABECERA },
        { backgroundColor: c.arriba },
      ]}
    >
      <View style={styles.barra}>
        <Animated.View style={[styles.logoCaja, estiloLogo]}>
          <Image
            accessibilityLabel="Logo de ReLoop"
            source={LOGO}
            contentFit="contain"
            tintColor={c.texto}
            transition={0}
            style={styles.logo}
          />
        </Animated.View>
        <Animated.View style={[styles.derecha, estiloDerecha]}>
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
              color={c.texto}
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
            <IconoFavoritoLinea size={26} color={c.texto} />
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
            />
          </PressableScale>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Fija arriba, de orilla a orilla, encima de la lista
  cabecera: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  barra: {
    flex: 1,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // Proporción del PNG del logo (con su aire alrededor)
  logo: { width: 76, height: 38 },
  // Se achica desde su orilla izquierda, sin despegarse del margen
  logoCaja: { marginLeft: -4, transformOrigin: "left center" },
  derecha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    // Se achica desde su orilla derecha
    transformOrigin: "right center",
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
