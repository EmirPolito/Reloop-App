import MaskedViewOriginal, {
  type MaskedViewProps,
} from "@react-native-masked-view/masked-view";
import { Image } from "expo-image";
import { useState, type ComponentType, type ReactNode } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { G, Path } from "react-native-svg";

import { OrbAvatar } from "@/components/ui/AvatarOrbe";
import { FORMA, LIENZO, PremiumBadge } from "@/components/ui/InsigniaPremium";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { getInitials } from "@/utils/texto";

// Sus tipos son de una versión anterior de React (componente de clase): mismo componente, tipado
const MaskedView =
  MaskedViewOriginal as unknown as ComponentType<MaskedViewProps>;

/** La insignia mide un poco más de la mitad del avatar y sobresale por la esquina */
const ESCALA_INSIGNIA = 0.58;
/** Sobresale por abajo y casi no por la derecha, para que no tape la cara del avatar */
const LUGAR_INSIGNIA = { right: -2, bottom: -6 };
/** Espacio entre la insignia y el avatar: delgado y casi igual en todos los tamaños */
const SEPARACION = 0.04;
const SEPARACION_MINIMA = 1.5;
const SEPARACION_MAXIMA = 2;

/**
 * Avatar circular de una persona, en el orden en que lo elige en Editar perfil: su foto;
 * si no tiene, el avatar orbe; y si tampoco, sus iniciales. Si la foto no carga, cae a lo
 * siguiente sin dejar el círculo vacío. Con `premium` lleva la insignia en la esquina
 * inferior derecha (quieta: en listas largas no se anima cada una) y el avatar se recorta a su
 * alrededor, para que no se encimen; no cambia su tamaño.
 */
export function UserAvatar({
  premium = false,
  ajusteInsignia,
  ...props
}: {
  photo: string | null;
  orb: number | null;
  name: string;
  size: number;
  style?: StyleProp<ViewStyle>;
  premium?: boolean;
  /** Tamaño y posición de la insignia si no deben ser los de siempre */
  ajusteInsignia?: { escala: number; right: number; bottom: number };
}) {
  if (!premium) return <AvatarBase {...props} />;
  const insignia = Math.round(
    props.size * (ajusteInsignia?.escala ?? ESCALA_INSIGNIA),
  );
  const { right, bottom } = ajusteInsignia ?? LUGAR_INSIGNIA;
  return (
    <View style={{ width: props.size, height: props.size }}>
      <Recorte
        lado={props.size}
        insignia={insignia}
        right={right}
        bottom={bottom}
      >
        <AvatarBase {...props} />
      </Recorte>
      <View
        pointerEvents="none"
        style={[
          estilos.insignia,
          { width: insignia, height: insignia, right, bottom },
        ]}
      >
        <PremiumBadge size={insignia} variant="static" />
      </View>
    </View>
  );
}

/**
 * Le quita al avatar la silueta de la insignia, un poco más grande: el hueco deja ver lo que haya
 * detrás, así se ve bien sobre cualquier fondo.
 */
function Recorte({
  lado,
  insignia,
  right,
  bottom,
  children,
}: {
  lado: number;
  insignia: number;
  right: number;
  bottom: number;
  children: ReactNode;
}) {
  const escala = insignia / LIENZO;
  const separacion = Math.min(
    Math.max(lado * SEPARACION, SEPARACION_MINIMA),
    SEPARACION_MAXIMA,
  );
  // La forma mide unas 9.4 unidades del centro a la orilla
  const crecida = escala + separacion / 9.4;
  const x = lado - right - insignia / 2;
  const y = lado - bottom - insignia / 2;
  const lugar = `translate(${x} ${y}) scale(${crecida}) translate(-11 -11)`;
  // Todo lleno menos la silueta
  const lleno = `M-500 -500H500V500H-500Z${FORMA}`;
  const tamano = { width: lado, height: lado };

  if (Platform.OS === "web") {
    // En web `MaskedView` no recorta (dibuja la máscara encima): máscara CSS
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}"><path transform="${lugar}" fill-rule="evenodd" d="${lleno}"/></svg>`;
    const maskImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    return <View style={[tamano, { maskImage } as object]}>{children}</View>;
  }
  return (
    <MaskedView
      style={tamano}
      maskElement={
        <Svg width={lado} height={lado}>
          <G transform={lugar}>
            <Path d={lleno} fill="#000000" fillRule="evenodd" />
          </G>
        </Svg>
      }
    >
      {children}
    </MaskedView>
  );
}

function AvatarBase({
  photo,
  orb,
  name,
  size,
  style,
}: {
  photo: string | null;
  orb: number | null;
  name: string;
  size: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { styles } = useAppTheme();
  // Se recuerda qué foto falló: si cambia la foto, se vuelve a intentar
  const [fotoFallida, setFotoFallida] = useState<string | null>(null);
  const circulo = { width: size, height: size, borderRadius: size / 2 };

  if (photo && photo !== fotoFallida) {
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel={`Foto de ${name}`}
        style={[styles.avatar, circulo, style]}
      >
        <Image
          source={{ uri: optimizedImageUrl(photo, size * 3) ?? photo }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
          onError={() => setFotoFallida(photo)}
          style={StyleSheet.absoluteFill}
        />
      </View>
    );
  }

  if (orb !== null) {
    return <OrbAvatar orb={orb} name={name} size={size} style={style} />;
  }

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Avatar de ${name}`}
      style={[styles.avatar, circulo, style]}
    >
      <Text style={[styles.avatarInitials, { fontSize: size * 0.36 }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  insignia: { position: "absolute" },
});
