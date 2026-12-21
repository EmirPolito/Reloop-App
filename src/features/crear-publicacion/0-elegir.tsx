import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { useCallback, type ReactNode } from "react";
import { StyleSheet, View, type ImageStyle } from "react-native";
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { PolvoTarjeta } from "./components/PolvoTarjeta";
import { FORM_CATEGORY_LABELS } from "./logica/reglasBorrador";

interface Opcion {
  descripcion: string;
  /** Degradado de izquierda a derecha, como el banner de Premium del perfil */
  colores: [string, string];
  imagen: number;
  /** Cada imagen trae distinto margen transparente: así se ven parejas y centradas */
  medida: ImageStyle;
}

/** Un poco más que el banner del perfil */
const ALTO_TARJETA = 115;

const OPCIONES: Record<CategoryId, Opcion> = {
  mascota: {
    descripcion: "Encuentra un hogar para una mascota",
    colores: ["#7A4A2B", "#BC875C"],
    imagen: require("@/assets/images/crear-publicacion/adopciones.png"),
    medida: { width: 94, height: 141, marginTop: -7 },
  },
  cambio: {
    descripcion: "Cambia lo que no usas por algo que necesites",
    colores: ["#23262F", "#565E72"],
    imagen: require("@/assets/images/crear-publicacion/intercambios.png"),
    medida: { width: 184, height: 110.5 },
  },
  donacion: {
    descripcion: "Regala lo que ya no usas a tu comunidad",
    colores: ["#EC6F0C", "#FFA733"],
    imagen: require("@/assets/images/crear-publicacion/donaciones.png"),
    medida: { width: 116, height: 93 },
  },
  servicio: {
    descripcion: "Ofrece y comparte servicios de streaming",
    colores: ["#6434EE", "#9B6BFF"],
    imagen: require("@/assets/images/crear-publicacion/servicios.png"),
    medida: { width: 139, height: 139, marginTop: 18 },
  },
  comida: {
    descripcion: "Vende tus platillos y postres en tu comunidad",
    colores: ["#DE3337", "#FF6B5E"],
    imagen: require("@/assets/images/crear-publicacion/comidas.png"),
    medida: { width: 114, height: 114 },
  },
  venta: {
    descripcion: "Vende productos nuevos o usados en tu campus",
    colores: ["#2075FD", "#00AAFE"],
    imagen: require("@/assets/images/crear-publicacion/ventas.png"),
    medida: { width: 122, height: 122, marginLeft: 14 },
  },
};

/** En segundos: el reloj avanza parejo mientras la pantalla está abierta */
const UNA_HORA = 3600;

const IMAGEN_ANUNCIO = require("@/assets/images/crear-publicacion/anuncios.png");

/** El mismo orden de las categorías del inicio; los anuncios van al final */
const ORDEN: readonly CategoryId[] = [
  "comida",
  "venta",
  "mascota",
  "servicio",
  "cambio",
  "donacion",
];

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
  const reloj = useSharedValue(0);
  useFocusEffect(
    useCallback(() => {
      reloj.set(
        withTiming(reloj.get() + UNA_HORA, {
          duration: UNA_HORA * 1000,
          easing: Easing.linear,
        }),
      );
      return () => cancelAnimation(reloj);
    }, [reloj]),
  );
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
        {ORDEN.map((id) => {
          const { descripcion, colores, imagen, medida } = OPCIONES[id];
          return (
            <Tarjeta
              key={id}
              nombre={FORM_CATEGORY_LABELS[id]}
              descripcion={descripcion}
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
