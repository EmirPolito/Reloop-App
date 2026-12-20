import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { conSalida } from "@/components/salidaModulo";
import { ENTRADA_MODULO } from "@/constants/animaciones";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { CabeceraLegal } from "./1-cabecera";
import { TextoDocumento } from "./2-documento";
import type { DocumentoLegal } from "./logica/textosLegales";

const ENTRADA = FadeInDown.duration(ENTRADA_MODULO.timing.duration)
  .easing(ENTRADA_MODULO.timing.easing)
  .withInitialValues({
    transform: [{ translateY: ENTRADA_MODULO.desplazamiento }],
  });

/** Créditos: espera antes de empezar a desplazarse solo (ms) */
const ESPERA_CREDITOS = 2000;
/** Créditos: velocidad del desplazamiento automático, lenta para ir leyendo (px/s) */
const VELOCIDAD_CREDITOS = 9;

/**
 * Documento legal (política de privacidad o términos) en su propia pantalla, para leerlo
 * desde los ajustes del perfil. Encabezado flotante sin tarjeta: botón de volver de cristal y
 * título al centro; el texto pasa por detrás y, al hacer scroll, aparece una neblina del color
 * del fondo que lo difumina bajo el título.
 *
 * Con `creditos` (Acerca de la app) se lee como unos créditos: más aire entre apartados, a los
 * 2 s empieza a desplazarse solo, lento, hasta el final (se detiene si la persona lo toca), y
 * cierra con lo que se pase en `creditos` (el logo y los fundadores: `3-creditos.tsx`).
 */
export function PantallaLegal({
  documento,
  creditos,
}: {
  documento: DocumentoLegal;
  creditos?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { back } = useNavegacion();
  // Alto del encabezado flotante: el texto empieza debajo de él
  const [altoCabecera, setAltoCabecera] = useState(0);

  const desplazado = useSharedValue(0);
  // Créditos: a dónde lleva el desplazamiento automático (-1 = no está desplazando)
  const destinoAuto = useSharedValue(-1);
  // La persona tocó el scroll: el automático ya no empieza o se detiene donde va
  const tocado = useSharedValue(false);
  const alHacerScroll = useAnimatedScrollHandler({
    onScroll: (event) => desplazado.set(event.contentOffset.y),
    onBeginDrag: () => {
      tocado.set(true);
      cancelAnimation(destinoAuto);
      destinoAuto.set(-1);
    },
  });
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  useDerivedValue(() => {
    const y = destinoAuto.get();
    if (y >= 0) scrollTo(scrollRef, 0, y, false);
  });
  const reducido = useReducedMotion();
  // Medidas del scroll: se leen al momento de arrancar, sin volver a programar la espera cada
  // vez que cambian (antes cada nueva medida cancelaba la espera y nunca arrancaba)
  const medidas = useRef({ vista: 0, contenido: 0 });
  const [medido, setMedido] = useState(false);
  const medir = (cambio: Partial<{ vista: number; contenido: number }>) => {
    Object.assign(medidas.current, cambio);
    if (medidas.current.vista > 0 && medidas.current.contenido > 0) {
      setMedido(true);
    }
  };
  const conCreditos = creditos != null;
  useEffect(() => {
    if (!conCreditos || reducido || !medido) return;
    const espera = setTimeout(() => {
      const maximo = medidas.current.contenido - medidas.current.vista;
      if (maximo <= 0 || tocado.get()) return;
      const desde = desplazado.get();
      destinoAuto.set(desde);
      destinoAuto.set(
        withTiming(maximo, {
          duration: ((maximo - desde) / VELOCIDAD_CREDITOS) * 1000,
          easing: Easing.linear,
        }),
      );
    }, ESPERA_CREDITOS);
    return () => clearTimeout(espera);
  }, [conCreditos, reducido, medido, desplazado, destinoAuto, tocado]);

  return (
    <View style={styles.pantalla}>
      <Animated.View entering={ENTRADA} style={styles.pantalla}>
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={alHacerScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          onLayout={(e) => medir({ vista: e.nativeEvent.layout.height })}
          onContentSizeChange={(_, alto) => medir({ contenido: alto })}
          contentContainerStyle={[
            styles.contenido,
            creditos ? styles.contenidoCreditos : null,
            {
              // En los créditos el texto empieza más separado del encabezado
              paddingTop: altoCabecera + (creditos ? 34 : 14),
              paddingBottom: insets.bottom + (creditos ? 12 : 32),
            },
          ]}
        >
          <TextoDocumento documento={documento} comoCreditos={conCreditos} />
          {creditos}
        </Animated.ScrollView>
      </Animated.View>

      {/* Encabezado flotante, sin tarjeta de fondo: el texto pasa por detrás */}
      <CabeceraLegal
        titulo={documento.titulo}
        alto={altoCabecera}
        desplazado={desplazado}
        onLayout={(e) => setAltoCabecera(e.nativeEvent.layout.height)}
        onVolver={() => conSalida(back)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { paddingHorizontal: 20, gap: 18 },
  // Créditos: más aire entre apartados, para leerlo por partes
  contenidoCreditos: { gap: 36 },
});
