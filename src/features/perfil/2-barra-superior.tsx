import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type DerivedValue,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { UserAvatar } from "@/components/ui/AvatarUsuario";
import { Text } from "@/components/ui/Texto";
import { fondoPerfil } from "./logica/estilos";
import type { DatosPerfil } from "./logica/temasPerfil";

/** Alto del header ya colapsado (sin contar la barra de estado) */
export const ALTO_HEADER = 57;
/** Avatar pequeño que entra al header junto al nombre */
const LADO_AVATAR_HEADER = 38;

/** Botón redondo translúcido del header (editar perfil, mensaje, menú) */
export function BotonHeaderPerfil({
  etiqueta,
  onPress,
  children,
}: {
  etiqueta: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={6}
      style={estilos.botonHeader}
    >
      {children}
    </PressableScale>
  );
}

/**
 * Lo fijo de arriba del perfil, encima del scroll:
 * - El header (fondo sólido con avatar, nombre y publicaciones), que baja entero desde arriba:
 *   sin fundido, así nunca se ve el contenido a través. La capa nunca cambia de orden respecto
 *   al scroll (en iOS reordenaría sus vistas a mitad del gesto).
 * - Los botones, que se quedan siempre en su sitio.
 */
export function BarraSuperior({
  profile,
  isDark,
  premium,
  publicaciones,
  derecha,
  insetTop,
  visible,
}: {
  profile: DatosPerfil;
  isDark: boolean;
  premium: boolean;
  /** Cuántas publicaciones tiene (para el subtítulo) */
  publicaciones: number;
  derecha?: ReactNode;
  insetTop: number;
  /** De 0 (escondido arriba) a 1 (a la vista) */
  visible: DerivedValue<number>;
}) {
  const alto = insetTop + ALTO_HEADER;
  const estiloHeader = useAnimatedStyle(() => ({
    transform: [{ translateY: (visible.get() - 1) * alto }],
  }));
  const colorTexto = isDark ? "#F1F5F9" : "#101010";

  return (
    <>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          estilos.header,
          {
            height: alto,
            paddingTop: insetTop,
            backgroundColor: fondoPerfil(isDark),
          },
          estiloHeader,
        ]}
      >
        <View style={estilos.titulo}>
          {/* El avatar entra al header junto con el nombre cuando el grande se esconde */}
          <View style={estilos.avatarHeader}>
            <UserAvatar
              photo={profile.photo}
              orb={profile.orb}
              name={profile.name}
              size={LADO_AVATAR_HEADER}
            />
          </View>
          <View style={estilos.textoTitulo}>
            <View style={estilos.filaTitulo}>
              <Text
                numberOfLines={1}
                style={[estilos.tituloNombre, { color: colorTexto }]}
              >
                {profile.name}
              </Text>
              {premium ? (
                <PremiumBadge
                  size={18}
                  variant="static"
                  style={{ marginTop: 2, marginLeft: -2 }}
                />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[estilos.tituloSub, { color: colorTexto }]}
            >
              {publicaciones} {publicaciones === 1 ? "subido" : "subidos"}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View
        pointerEvents="box-none"
        style={[estilos.botones, { top: insetTop, height: ALTO_HEADER }]}
      >
        {derecha}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0 },
  botonHeader: {
    width: 38,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  titulo: {
    flex: 1,
    paddingLeft: 19,
    // Deja libre el lado de los botones
    paddingRight: 112,
    paddingBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarHeader: { borderRadius: 100, borderWidth: 0, overflow: "hidden" },
  textoTitulo: { flex: 1, minWidth: 0, top: -3 },
  filaTitulo: { flexDirection: "row", alignItems: "center", gap: 5 },
  tituloNombre: {
    flexShrink: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 14.5,
  },
  tituloSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    opacity: 0.65,
  },
  botones: {
    position: "absolute",
    right: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 4,
  },
});
