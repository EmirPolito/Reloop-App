import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PUBLICACIONES } from "@/features/auth/components/CarruselFondo";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { fondoPerfil } from "./logica/estilos";

/** Alto de la portada (sin contar la barra de estado) */
export const ALTO_PORTADA = 232;
/** Lo que la imagen sigue por detrás del nombre, sin empujar el contenido */
const COLA_PORTADA = 36;
/** Ancho al que se pide la imagen */
const ANCHO_PORTADA = 900;

/**
 * Portada del perfil: una sola imagen (el fondo elegido en Editar perfil o, sin él, una foto
 * de ejemplo de Iniciar sesión) que se difumina hacia el fondo de la pantalla.
 */
export function PortadaPerfil({
  cover,
  isDark,
}: {
  cover: string | null;
  isDark: boolean;
}) {
  const insets = useSafeAreaInsets();
  // El fondo sin su canal alfa, para armar las paradas del degradado
  const base = fondoPerfil(isDark).slice(0, 7);

  return (
    <View
      pointerEvents="none"
      // El scroll empieza bajo la barra de estado: la portada sube hasta la hora
      style={{
        marginTop: -insets.top,
        marginBottom: -COLA_PORTADA,
        height: insets.top + ALTO_PORTADA + COLA_PORTADA,
      }}
    >
      <Image
        source={
          cover
            ? { uri: optimizedImageUrl(cover, ANCHO_PORTADA) ?? cover }
            : PUBLICACIONES[1]
        }
        contentFit="cover"
        // La foto de ejemplo, encuadrada arriba: el borde de su mesa quedaba como una línea blanca
        contentPosition={cover ? "center" : { top: "30%", left: "50%" }}
        cachePolicy="memory-disk"
        transition={200}
        style={StyleSheet.absoluteFill}
      />
      {/* Solo abajo (arriba la imagen va limpia), en curva suave para que no se marque línea */}
      <LinearGradient
        colors={[
          `${base}00`,
          `${base}1A`,
          `${base}5A`,
          `${base}A5`,
          `${base}E5`,
          base,
        ]}
        locations={[0.42, 0.53, 0.65, 0.76, 0.88, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
