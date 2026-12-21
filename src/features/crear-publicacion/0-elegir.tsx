import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import {
  ORDEN_TARJETAS,
  TARJETAS_CATEGORIA,
} from "@/constants/tarjetasCategoria";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { PolvoTarjeta, useRelojPolvo } from "./components/PolvoTarjeta";
import { FORM_CATEGORY_LABELS } from "./logica/reglasBorrador";

/** Un poco más que el banner del perfil */
const ALTO_TARJETA = 115;

const DESCRIPCIONES: Record<CategoryId, string> = {
  mascota: "Encuentra un hogar para una mascota",
  cambio: "Cambia lo que no usas por algo que necesites",
  donacion: "Regala lo que ya no usas a tu comunidad",
  servicio: "Ofrece y comparte servicios de streaming",
  comida: "Vende tus platillos y postres en tu comunidad",
  venta: "Vende productos nuevos o usados en tu campus",
};

const IMAGEN_ANUNCIO = require("@/assets/images/crear-publicacion/anuncios.png");

/** Paso 1: el subtítulo, la descripción y una tarjeta de color por cada cosa que se puede crear */
export function ElegirQueCrear({
  onElegir,
  onAnuncio,
}: {
  onElegir: (id: CategoryId) => void;
  onAnuncio: () => void;
}) {
  const { isDark } = useAppTheme();
  // Un solo reloj para el polvo de todas las tarjetas; se detiene al salir de la pantalla
  const reloj = useRelojPolvo();
  return (
    <>
      <Text
        style={[estilos.subtitulo, { color: isDark ? "#F1F5F9" : "#101010" }]}
      >
        ¿Qué quieres publicar?
      </Text>
      <Text
        style={[estilos.descripcion, { color: isDark ? "#C4C7CC" : "#6B6B6B" }]}
      >
        Elige el tipo; luego agregas fotos y datos.
      </Text>

      <View style={estilos.opciones}>
        {ORDEN_TARJETAS.map((id) => {
          const { colores, imagen, medida } = TARJETAS_CATEGORIA[id];
          return (
            <Tarjeta
              key={id}
              nombre={FORM_CATEGORY_LABELS[id]}
              descripcion={DESCRIPCIONES[id]}
              colores={colores}
              reloj={reloj}
              onPress={() => onElegir(id)}
            >
              <Image
                source={imagen}
                contentFit="contain"
                transition={0}
                style={medida}
              />
            </Tarjeta>
          );
        })}
        {/* Solo Premium: su pantalla lo explica a quien no lo tiene */}
        <Tarjeta
          nombre="Anuncio"
          descripcion="Comparte un aviso o un evento importante"
          colores={["#6B7280", "#A6AEBB"]}
          reloj={reloj}
          onPress={onAnuncio}
        >
          <Image
            source={IMAGEN_ANUNCIO}
            contentFit="contain"
            transition={0}
            style={estilos.anuncio}
          />
        </Tarjeta>
      </View>
    </>
  );
}

/** Con el estilo del banner del perfil: degradado, polvo, textos a la izquierda e imagen a la derecha */
function Tarjeta({
  nombre,
  descripcion,
  colores,
  reloj,
  onPress,
  children,
}: {
  nombre: string;
  descripcion: string;
  colores: [string, string];
  reloj: SharedValue<number>;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${nombre}. ${descripcion}`}
      onPress={onPress}
      scaleTo={0.97}
    >
      <LinearGradient
        colors={colores}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={estilos.tarjeta}
      >
        <PolvoTarjeta
          semilla={nombre.charCodeAt(0) + nombre.charCodeAt(1)}
          reloj={reloj}
        />
        <View style={estilos.textos}>
          <Text numberOfLines={1} style={estilos.nombre}>
            {nombre}
          </Text>
          <Text numberOfLines={3} style={estilos.detalle}>
            {descripcion}
          </Text>
        </View>
        {/* Con su propio espacio: los textos nunca la tocan */}
        <View style={estilos.imagen}>{children}</View>
      </LinearGradient>
    </PressableScale>
  );
}

const estilos = StyleSheet.create({
  subtitulo: {
    marginTop: 23,
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
    letterSpacing: -0.4,
  },
  descripcion: {
    marginTop: 4,
    marginBottom: 22,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  opciones: { gap: 16 },
  tarjeta: {
    height: ALTO_TARJETA,
    borderRadius: 20,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 18,
    paddingRight: 14,
  },
  // Arriba a la izquierda
  textos: { flex: 1, minWidth: 0, alignSelf: "flex-start", paddingTop: 18 },
  nombre: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 19.5,
    letterSpacing: -0.3,
    color: "#FFFFFF",
  },
  detalle: {
    marginTop: 9,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    lineHeight: 18.5,
    color: "rgba(255,255,255,0.88)",
  },
  anuncio: { width: 146, height: 146, marginTop: 8 },
  imagen: {
    width: 118,
    height: ALTO_TARJETA,
    alignItems: "center",
    justifyContent: "center",
  },
});
