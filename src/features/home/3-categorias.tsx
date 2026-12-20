import { Image } from "expo-image";
import { memo, useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { CATEGORY_IMAGES_CRISTAL } from "@/constants/iconos";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { coloresInicio } from "./estilos";

/** Margen de la lista del inicio a cada lado */
const MARGEN_LISTA = 16;
/** Lo que sube la curva de la zona gris sobre la parte de arriba (un arco bajo y ancho) */
export const ALTO_CURVA = 34;
const LADO_CUADRO = 72;
/** El aro de la elegida: su grosor y el aire entre él y el cuadro */
const ARO = 2;
const AIRE_ARO = 3;
const LADO_ARO = LADO_CUADRO + (ARO + AIRE_ARO) * 2;
const RADIO_CUADRO = 22;

const ORDEN: CategoryId[] = [
  "comida",
  "donacion",
  "cambio",
  "venta",
  "mascota",
  "servicio",
];

/**
 * El borde de arriba de la zona gris: una curva que sube sobre la parte blanca. Va al pie de
 * la parte blanca, pegada a esta sección: dibujada desde aquí quedaba debajo de la fila de
 * arriba y no se veía.
 */
export function CurvaZonaGris() {
  const { isDark } = useAppTheme();
  // La capa va de orilla a orilla; el SVG con "100%" tomaba el ancho sin el relleno de la
  // parte blanca y la curva quedaba corta y chueca a la derecha
  return (
    <View pointerEvents="none" style={styles.curva}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
      >
        {/* Segmento de un círculo grande: las orillas entran inclinadas (no verticales, que
            la hacían ver circular) y la cima es ancha (no puntiaguda) */}
        <Path
          d="M0 20 C25 -6 75 -6 100 20 Z"
          fill={coloresInicio(isDark).abajo}
        />
      </Svg>
    </View>
  );
}

/**
 * Donde empieza la zona gris: "Categorías" y los cuadros redondeados que se deslizan de
 * lado; tocar uno filtra la lista y volver a tocarlo lo quita.
 */
export const CategoriasInicio = memo(function CategoriasInicio({
  activeCategory,
  onToggleCategory,
}: {
  activeCategory: CategoryId | null;
  onToggleCategory: (category: CategoryId) => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresInicio(isDark);
  // La elegida se marca en el mismo toque (estado propio) y el filtro, que vuelve a dibujar
  // todo el inicio, se aplica después: así el toque responde al instante. Si la categoría
  // cambia desde otro lado (limpiar filtros), se sigue a esa
  const [elegida, setElegida] = useState(activeCategory);
  const [activaAntes, setActivaAntes] = useState(activeCategory);
  if (activaAntes !== activeCategory) {
    setActivaAntes(activeCategory);
    setElegida(activeCategory);
  }
  const alTocar = useCallback(
    (categoria: CategoryId) => {
      setElegida((actual) => (actual === categoria ? null : categoria));
      onToggleCategory(categoria);
    },
    [onToggleCategory],
  );

  return (
    <View style={[styles.zona, { backgroundColor: c.abajo }]}>
      <Text
        accessibilityRole="header"
        style={[styles.titulo, { color: c.texto }]}
      >
        Categorías
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fila}
      >
        {ORDEN.map((id) => {
          const activa = elegida === id;
          const { label } = categoryFor(id);
          return (
            <PressableScale
              key={id}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: activa }}
              onPress={() => alTocar(id)}
              scaleTo={0.94}
              style={styles.opcion}
            >
              <View
                style={[
                  styles.aro,
                  { borderColor: activa ? c.acento : "transparent" },
                ]}
              >
                <View style={[styles.cuadro, { backgroundColor: c.tarjeta }]}>
                  <Image
                    source={CATEGORY_IMAGES_CRISTAL[id]}
                    contentFit="contain"
                    transition={0}
                    style={styles.icono}
                  />
                </View>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.etiqueta,
                  { color: activa ? c.acento : c.texto },
                ]}
              >
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  // Hasta las orillas de la pantalla
  zona: { marginHorizontal: -MARGEN_LISTA, paddingBottom: 6 },
  // Al pie de la parte blanca, un pixel más abajo para que no quede una línea
  curva: {
    position: "absolute",
    bottom: -1,
    left: 0,
    right: 0,
    height: ALTO_CURVA,
  },
  titulo: {
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  fila: { paddingHorizontal: MARGEN_LISTA - AIRE_ARO - ARO, gap: 6 },
  opcion: { alignItems: "center", gap: 6, width: LADO_ARO },
  aro: {
    width: LADO_ARO,
    height: LADO_ARO,
    borderRadius: RADIO_CUADRO + ARO + AIRE_ARO,
    borderWidth: ARO,
    alignItems: "center",
    justifyContent: "center",
  },
  cuadro: {
    width: LADO_CUADRO,
    height: LADO_CUADRO,
    borderRadius: RADIO_CUADRO,
    alignItems: "center",
    justifyContent: "center",
  },
  icono: { width: 46, height: 46 },
  etiqueta: { fontFamily: "Inter_500Medium", fontSize: 12.5 },
});
