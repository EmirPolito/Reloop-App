import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import {
  ORDEN_TARJETAS,
  TARJETAS_CATEGORIA,
} from "@/constants/tarjetasCategoria";
import {
  PolvoTarjeta,
  useRelojPolvo,
} from "@/features/crear-publicacion/components/PolvoTarjeta";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { portadaCategoria } from "../logica/precargaPortadas";

/** Separación entre tarjetas, de lado y hacia abajo */
const SEPARACION = 11;
/** Lo que se salen del margen de la pantalla a cada lado: así son más anchas */
const FUERA_DEL_MARGEN = 6;
const ALTO_TARJETA = 82;
const ALTO_IMAGEN = 62;
/**
 * La imagen va centrada a lo alto de la tarjeta y apenas más abajo (esto): así se ve igual de
 * acomodada aunque la tarjeta cambie de alto
 */
const BAJO_DEL_CENTRO = 2;
const ABAJO_IMAGEN = (ALTO_TARJETA - ALTO_IMAGEN) / 2 - BAJO_DEL_CENTRO;
/** Las imágenes, respecto a las de crear publicación (ahí la tarjeta ocupa todo el ancho) */
const ESCALA_IMAGEN = 0.63;
/** La de intercambios es más ancha: más grande tocaría el nombre */
const ESCALA_INTERCAMBIOS = 0.57;

/**
 * Categorías de dos en dos, con el diseño de las tarjetas de crear publicación pero sin
 * descripción: el nombre arriba a la izquierda y la imagen abajo a la derecha
 */
export const CategoriasBusqueda = memo(function CategoriasBusqueda({
  onElegirCategoria,
}: {
  onElegirCategoria: (categoria: CategoryId) => void;
}) {
  const reloj = useRelojPolvo();
  return (
    <View style={styles.contenedor}>
      {ORDEN_TARJETAS.map((id) => {
        const { colores, medida } = TARJETAS_CATEGORIA[id];
        const nombre = categoryFor(id).label;
        const escala = id === "cambio" ? ESCALA_INTERCAMBIOS : ESCALA_IMAGEN;
        return (
          <PressableScale
            key={id}
            scaleTo={0.97}
            onPress={() => onElegirCategoria(id)}
            accessibilityRole="button"
            accessibilityLabel={nombre}
            style={styles.tarjeta}
          >
            <LinearGradient
              colors={colores}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.fondo}
            >
              <PolvoTarjeta
                semilla={nombre.charCodeAt(0) + nombre.charCodeAt(1)}
                reloj={reloj}
                puntos={7}
              />
              <View
                style={[
                  styles.imagen,
                  id === "servicio" && styles.imagenServicio,
                ]}
              >
                <Image
                  source={portadaCategoria(id)}
                  contentFit="contain"
                  cachePolicy="memory"
                  transition={0}
                  style={{
                    width: medida.width * escala,
                    height: medida.height * escala,
                    marginTop: (medida.marginTop ?? 0) * escala,
                    marginLeft: (medida.marginLeft ?? 0) * escala,
                  }}
                />
              </View>
              <Text numberOfLines={1} style={styles.nombre}>
                {nombre}
              </Text>
            </LinearGradient>
          </PressableScale>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SEPARACION,
    marginHorizontal: -FUERA_DEL_MARGEN,
  },
  // Dos por fila: ninguna cabe tres veces y crecen parejo hasta llenarla
  tarjeta: { flexBasis: "40%", flexGrow: 1 },
  fondo: {
    height: ALTO_TARJETA,
    borderRadius: 18,
    overflow: "hidden",
    paddingLeft: 14,
    paddingTop: 10,
  },
  nombre: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13.5,
    letterSpacing: -0.3,
    color: "#FFFFFF",
  },
  // Debajo del nombre: nunca se tocan
  imagen: {
    position: "absolute",
    right: 2,
    bottom: ABAJO_IMAGEN,
    width: 78,
    height: ALTO_IMAGEN,
    alignItems: "center",
    justifyContent: "center",
  },
  // Un poco más arriba y a la izquierda que las demás
  imagenServicio: { right: 7, bottom: ABAJO_IMAGEN + 5 },
});
