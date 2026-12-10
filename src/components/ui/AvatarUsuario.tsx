import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { OrbAvatar } from "@/components/ui/AvatarOrbe";
import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { getInitials } from "@/utils/texto";

/** La insignia mide un poco más de la mitad del avatar y sobresale por la esquina */
const ESCALA_INSIGNIA = 0.58;

/**
 * Avatar circular de una persona, en el orden en que lo elige en Editar perfil: su foto;
 * si no tiene, el avatar orbe; y si tampoco, sus iniciales. Si la foto no carga, cae a lo
 * siguiente sin dejar el círculo vacío. Con `premium` lleva la insignia en la esquina
 * inferior derecha (quieta: en listas largas no se anima cada una); no cambia su tamaño.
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
  return (
    <View style={{ width: props.size, height: props.size }}>
      <AvatarBase {...props} />
      <View
        pointerEvents="none"
        style={[
          estilos.insignia,
          { width: insignia, height: insignia },
          ajusteInsignia && {
            right: ajusteInsignia.right,
            bottom: ajusteInsignia.bottom,
          },
        ]}
      >
        <PremiumBadge size={insignia} variant="static" />
      </View>
    </View>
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
  // Sobresale por abajo y casi no por la derecha, para que no tape la cara del avatar
  insignia: { position: "absolute", right: -2, bottom: -6 },
});
