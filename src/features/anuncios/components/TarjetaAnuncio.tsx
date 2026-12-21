import MaskedViewOriginal, {
  type MaskedViewProps,
} from "@react-native-masked-view/masked-view";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { LinearGradient } from "expo-linear-gradient";
import { memo, type ComponentType } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import type { Anuncio } from "../logica/reglasAnuncio";

// Sus tipos son de una versión anterior de React (componente de clase): mismo componente, tipado
const MaskedView =
  MaskedViewOriginal as unknown as ComponentType<MaskedViewProps>;

export const RADIO_ANUNCIO = 26;
/** Alto del anuncio respecto a su ancho */
export const PROPORCION_ANUNCIO = 0.72;
/** Qué tanto del alto ocupa el degradado borroso de abajo */
const ALTO_DEGRADADO = 0.36;
/** El botón redondo de la flecha: del alto de la píldora de quien anuncia */
const LADO_FLECHA = 38;
/** El desenfoque solo en iOS: en Android sale caro y en web la máscara no aplica */
const CON_BLUR = Platform.OS === "ios";

const SOMBRA_TEXTO = {
  textShadowColor: "rgba(0,0,0,0.35)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};

function abrirLink(url: string) {
  if (url) Linking.openURL(url).catch(() => {});
}

/**
 * Un anuncio: la imagen de fondo; arriba a la izquierda, quien anuncia con su avatar; abajo,
 * sobre un degradado borroso, el título y la descripción, y la flecha que abre el link que
 * puso quien anuncia.
 */
export const TarjetaAnuncio = memo(function TarjetaAnuncio({
  anuncio,
  ancho,
  onAbrirPerfil,
}: {
  anuncio: Anuncio;
  ancho: number;
  onAbrirPerfil: (uid: string) => void;
}) {
  const perfil = usePerfilDe(anuncio.ownerId);
  const nombre = perfil?.name ?? "";
  const alto = Math.round(ancho * PROPORCION_ANUNCIO);
  const altoDegradado = Math.round(alto * ALTO_DEGRADADO);

  return (
    <View style={[estilos.tarjeta, { width: ancho, height: alto }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          source={{ uri: anuncio.imagenUrl }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={0}
          style={StyleSheet.absoluteFill}
        />

        {/* Abajo: el desenfoque se desvanece hacia arriba, con un oscuro para leer el texto */}
        <View
          pointerEvents="none"
          style={[estilos.abajo, { height: altoDegradado }]}
        >
          {CON_BLUR ? (
            <MaskedView
              style={StyleSheet.absoluteFill}
              maskElement={
                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.85)", "#000"]}
                  locations={[0, 0.45, 1]}
                  style={StyleSheet.absoluteFill}
                />
              }
            >
              <BlurView
                intensity={24}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            </MaskedView>
          ) : null}
          <LinearGradient
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.3)", "rgba(0,0,0,0.6)"]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View pointerEvents="none" style={estilos.pie}>
          <Text numberOfLines={1} style={estilos.titulo}>
            {anuncio.titulo}
          </Text>
          {anuncio.descripcion ? (
            <Text numberOfLines={2} style={estilos.descripcion}>
              {anuncio.descripcion}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Arriba a la derecha: la flecha que abre el link (la imagen no lo abre) */}
      <PressableScale
        accessibilityRole="link"
        accessibilityLabel={`Abrir el link de ${anuncio.titulo}`}
        disabled={!anuncio.link}
        onPress={() => abrirLink(anuncio.link)}
        hitSlop={6}
        scaleTo={0.92}
        style={estilos.flecha}
      >
        <Ionicons
          name="arrow-up"
          size={20}
          color="#FFFFFF"
          style={estilos.giroFlecha}
        />
      </PressableScale>

      {/* Arriba, fuera del toque del anuncio (un botón no va dentro de otro): quien anuncia */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nombre ? `Ver perfil de ${nombre}` : "Ver perfil"}
        onPress={() => onAbrirPerfil(anuncio.ownerId)}
        hitSlop={4}
        style={estilos.autor}
      >
        <AvatarVendedor
          ownerId={anuncio.ownerId}
          fallbackName={nombre}
          size={30}
        />
        <Text numberOfLines={1} style={estilos.nombre}>
          {nombre}
        </Text>
      </Pressable>
    </View>
  );
});

const estilos = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIO_ANUNCIO,
    overflow: "hidden",
    backgroundColor: "#2A2A2E",
  },
  abajo: { position: "absolute", left: 0, right: 0, bottom: 0 },
  autor: {
    position: "absolute",
    top: 12,
    left: 12,
    // Deja lugar a la flecha de la derecha
    maxWidth: "70%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 12,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  nombre: {
    flexShrink: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 13.5,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  pie: { position: "absolute", left: 16, right: 16, bottom: 14 },
  // Con el mismo fondo que la píldora de quien anuncia, y de su alto
  flecha: {
    position: "absolute",
    top: 12,
    right: 12,
    width: LADO_FLECHA,
    height: LADO_FLECHA,
    borderRadius: LADO_FLECHA / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  // La flecha hacia arriba, girada hacia la derecha
  giroFlecha: { transform: [{ rotate: "45deg" }] },
  titulo: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    letterSpacing: -0.4,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  descripcion: {
    marginTop: 0,
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    lineHeight: 17,
    color: "rgba(255,255,255,0.88)",
    ...SOMBRA_TEXTO,
  },
});
