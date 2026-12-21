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
/** En Android el desenfoque sale caro: ahí va solo el oscuro */
const CON_BLUR = Platform.OS !== "android";
/**
 * El desenfoque es progresivo, en dos capas: una muy ligera desde arriba y otra suave que entra
 * donde va el texto. `desde` y `hasta`: en qué parte del degradado aparece cada una.
 */
const CAPAS_BORROSAS = [
  { intensidad: 3, desde: 0, hasta: 0.7 },
  { intensidad: 7, desde: 0.15, hasta: 1 },
];
/** El oscuro de abajo: azul noche en vez de negro, para no apagar los colores de la foto */
const TONO = "8,11,20";
const OPACIDAD_TONO = 0.5;
const PASOS = 12;

/** De nada a `maximo`, con una curva que arranca y termina despacio (sin orillas ni franjas) */
function degradadoSuave(rgb: string, maximo: number, desde = 0, hasta = 1) {
  const colores: string[] = [];
  const posiciones: number[] = [];
  for (let i = 0; i <= PASOS; i++) {
    const t = i / PASOS;
    colores.push(`rgba(${rgb},${(maximo * t * t * (3 - 2 * t)).toFixed(3)})`);
    posiciones.push(desde + (hasta - desde) * t);
  }
  return {
    colores: colores as unknown as readonly [string, string, ...string[]],
    posiciones: posiciones as unknown as readonly [number, number, ...number[]],
  };
}
const OSCURO = degradadoSuave(TONO, OPACIDAD_TONO, 0, 0.85);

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

        {/* Abajo: el desenfoque crece hacia el texto, con un oscuro para leerlo */}
        <View
          pointerEvents="none"
          style={[estilos.abajo, { height: altoDegradado }]}
        >
          {CON_BLUR
            ? CAPAS_BORROSAS.map((capa) => (
                <CapaBorrosa key={capa.intensidad} {...capa} />
              ))
            : null}
          <LinearGradient
            colors={OSCURO.colores}
            locations={OSCURO.posiciones}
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

/** Un desenfoque que aparece poco a poco, de arriba a abajo */
function CapaBorrosa({
  intensidad,
  desde,
  hasta,
}: {
  intensidad: number;
  desde: number;
  hasta: number;
}) {
  const { colores, posiciones } = degradadoSuave("0,0,0", 1, desde, hasta);
  // El material del sistema sube la saturación: lo borroso conserva el color de la foto
  const tinte = "systemUltraThinMaterialDark";
  if (Platform.OS === "web") {
    // En web `MaskedView` no recorta (dibuja la máscara encima): máscara CSS
    const paradas = colores.map(
      (color, i) => `${color} ${posiciones[i] * 100}%`,
    );
    const maskImage = `linear-gradient(to bottom, ${paradas.join(", ")})`;
    return (
      <BlurView
        intensity={intensidad}
        tint={tinte}
        style={[StyleSheet.absoluteFill, { maskImage } as object]}
      />
    );
  }
  return (
    <MaskedView
      style={StyleSheet.absoluteFill}
      maskElement={
        <LinearGradient
          colors={colores}
          locations={posiciones}
          style={StyleSheet.absoluteFill}
        />
      }
    >
      <BlurView
        intensity={intensidad}
        tint={tinte}
        style={StyleSheet.absoluteFill}
      />
    </MaskedView>
  );
}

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
