import { Image } from "expo-image";
import { memo, useCallback, useMemo, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { IconoCategorias } from "@/components/iconos/iconosPublicacion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { EASE_OUT } from "@/constants/animaciones";
import { CATEGORY_IMAGES_CRISTAL } from "@/constants/iconos";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { coloresInicio } from "./estilos";

/** Margen de la lista del inicio a cada lado: la fila llega hasta las orillas */
const MARGEN_LISTA = 16;
/** Separación entre los cuadros */
const SEPARACION = 22;
/** El lugar de cada una: solo la elegida lleva fondo */
const LADO_CUADRO = 82;
const RADIO_CUADRO = 24;

/** Al tocar una categoría: se hunde al instante y regresa rápido */
const ESCALA_HUNDIDA = 0.92;
const HUNDIR = { duration: 60, easing: EASE_OUT };
const SOLTAR = { duration: 110, easing: EASE_OUT };
/** Si el dedo se mueve más que esto, está desplazando */
const MOVIMIENTO_TOQUE = 8;

const ORDEN: CategoryId[] = [
  "comida",
  "venta",
  "mascota",
  "servicio",
  "cambio",
  "donacion",
];

/**
 * Lado de cada icono: cada imagen llena distinto su lienzo, así se ven parejas. Las más
 * grandes casi llenan el cuadro.
 */
const LADO_ICONO: Record<CategoryId, number> = {
  comida: 66,
  venta: 70,
  mascota: 85,
  servicio: 87,
  cambio: 110,
  donacion: 85,
};

/**
 * Las categorías: arriba "Categorías" y, a la derecha, "Todas" (quita el filtro); debajo, los
 * iconos, sin fondo, que se deslizan de lado. Tocar uno filtra la
 * lista y volver a tocarlo lo quita.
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

  // "Todas": con una elegida, volver a tocarla la quita (mismo camino que tocar su cuadro)
  const alTocarTodas = useCallback(() => {
    if (elegida) alTocar(elegida);
  }, [elegida, alTocar]);

  return (
    <View style={styles.zona}>
      <View style={styles.encabezado}>
        <View style={styles.tituloConIcono}>
          <IconoCategorias size={18} />
          <Text
            accessibilityRole="header"
            style={[styles.titulo, { color: c.texto }]}
          >
            Categorías
          </Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Todas las categorías"
          accessibilityState={{ selected: elegida === null }}
          onPress={alTocarTodas}
          scaleTo={0.94}
          hitSlop={8}
        >
          <Text
            style={[
              styles.todas,
              {
                color: c.texto,
              },
            ]}
          >
            Todas
          </Text>
        </PressableScale>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fila}
      >
        {ORDEN.map((id) => {
          const activa = elegida === id;
          const { label } = categoryFor(id);
          return (
            <OpcionCategoria
              key={id}
              nombre={label}
              activa={activa}
              onPress={() => alTocar(id)}
            >
              <View
                style={[styles.cuadro, activa && { backgroundColor: c.marca }]}
              >
                <Image
                  source={CATEGORY_IMAGES_CRISTAL[id]}
                  contentFit="contain"
                  transition={0}
                  style={{ width: LADO_ICONO[id], height: LADO_ICONO[id] }}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.etiqueta,
                  {
                    color: c.texto,
                  },
                  activa && styles.etiquetaElegida,
                ]}
              >
                {label}
              </Text>
            </OpcionCategoria>
          );
        })}
      </ScrollView>
    </View>
  );
});

/**
 * Una categoría. Se hunde en el hilo de UI con el dedo, sin esperar al de JS (que al filtrar está
 * ocupado redibujando el inicio): así ni tarda en hundirse ni se queda pegada. El toque lo sigue
 * decidiendo el `Pressable`; el gesto nunca se activa, solo mira el dedo.
 */
function OpcionCategoria({
  nombre,
  activa,
  onPress,
  children,
}: {
  nombre: string;
  activa: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const escala = useSharedValue(1);
  const inicioX = useSharedValue(0);
  const inicioY = useSharedValue(0);
  const gesto = useMemo(() => {
    const soltar = () => {
      "worklet";
      escala.set(withTiming(1, SOLTAR));
    };
    return Gesture.Manual()
      .onTouchesDown((e) => {
        const dedo = e.allTouches[0];
        if (!dedo) return;
        inicioX.set(dedo.absoluteX);
        inicioY.set(dedo.absoluteY);
        escala.set(withTiming(ESCALA_HUNDIDA, HUNDIR));
      })
      .onTouchesMove((e, estado) => {
        const dedo = e.allTouches[0];
        if (!dedo) return;
        // Ya se está desplazando la fila o el inicio: no es un toque
        if (
          Math.abs(dedo.absoluteX - inicioX.get()) > MOVIMIENTO_TOQUE ||
          Math.abs(dedo.absoluteY - inicioY.get()) > MOVIMIENTO_TOQUE
        ) {
          soltar();
          estado.fail();
        }
      })
      .onTouchesUp((_e, estado) => {
        soltar();
        estado.fail();
      })
      .onTouchesCancelled((_e, estado) => {
        soltar();
        estado.fail();
      });
  }, [escala, inicioX, inicioY]);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ scale: escala.get() }],
  }));
  return (
    <GestureDetector gesture={gesto}>
      <Animated.View style={estilo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={nombre}
          accessibilityState={{ selected: activa }}
          onPress={onPress}
          style={styles.opcion}
        >
          {children}
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // Hasta las orillas de la pantalla
  zona: { marginHorizontal: -MARGEN_LISTA, marginTop: 8, marginBottom: 38 },
  encabezado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: MARGEN_LISTA,
    marginBottom: 12,
  },
  tituloConIcono: { flexDirection: "row", alignItems: "center", gap: 6 },
  titulo: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  todas: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  fila: {
    paddingHorizontal: MARGEN_LISTA,
    gap: SEPARACION,
  },
  opcion: { alignItems: "center", gap: 6, width: LADO_CUADRO },
  cuadro: {
    width: LADO_CUADRO,
    height: LADO_CUADRO,
    borderRadius: RADIO_CUADRO,
    alignItems: "center",
    justifyContent: "center",
  },
  etiqueta: { fontFamily: "Inter_500Medium", fontSize: 12.5 },
  // El siguiente grosor de Inter, del mismo color
  etiquetaElegida: { fontFamily: "Inter_600SemiBold" },
});
