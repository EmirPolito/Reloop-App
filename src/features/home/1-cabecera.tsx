import MaskedViewOriginal, {
  type MaskedViewProps,
} from "@react-native-masked-view/masked-view";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  memo,
  useCallback,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { PressableScale } from "@/components/PresionableEscala";
import {
  IconoNotificacion,
  IconoNotificacionRellena,
} from "@/components/ui/IconoNotificacion";
import { COLA_NEBLINA, Neblina } from "@/components/ui/Neblina";
import { CON_DESENFOQUE } from "@/components/ui/PildoraCristal";
import {
  ALTO_PILDORA_ICONO,
  FilaPildoras,
  PildoraOpcion,
} from "@/features/busqueda/components/PildoraOpcion";
import { ETIQUETA_BUSQUEDA } from "@/features/busqueda/logica/frasesBusqueda";
import { CATEGORIES } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { unreadBadgeLabel } from "@/features/notificaciones/logica/reglasNotificaciones";
import { useNotifications } from "@/features/notificaciones/logica/ProveedorNotificaciones";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { CATEGORY_IMAGES_CRISTAL } from "@/constants/iconos";
import { Text } from "@/components/ui/Texto";
import { IconoBusqueda } from "@/components/iconos/iconosPublicacion";
import { useEstilosInicio } from "./logica/estilos";

/** Separación con el borde de arriba de lo que queda fijo (la usa la búsqueda) */
export const MARGEN_FIJO = 8;
/** Alto de la cabecera (logo y botones de 45 con 5 de aire arriba) */
export const ALTO_CABECERA = 50;
/** Lo que la fila de píldoras ocupa: su alto más el aire de arriba y abajo de `FilaPildoras` */
export const ALTO_FILA_PILDORAS = 8 + ALTO_PILDORA_ICONO + 8;
/** Todo lo fijo de arriba (sin la barra de estado): la cabecera y, debajo, las píldoras */
export const ALTO_FIJO = ALTO_CABECERA + ALTO_FILA_PILDORAS;
/** Scroll en el que la neblina termina de aparecer (como en las páginas legales) */
const TRAMO_NEBLINA = 24;
const EASE = Easing.out(Easing.cubic);
/** Lo que hay que moverse en un sentido para que cuente como cambio de dirección */
const UMBRAL_DIRECCION = 6;
/** Sin píldoras, lo que la neblina baja de más bajo la cabecera */
const BAJO_SIN_PILDORAS = 6;
/** Las píldoras de categorías del header, apagadas por ahora (en `true` vuelven a salir) */
const PILDORAS_ACTIVAS = false;
/** Las píldoras bajan desde detrás de la cabecera; al irse, solo se desvanecen */
const ENTRADA_PILDORAS = FadeInDown.duration(220)
  .easing(EASE)
  .withInitialValues({ opacity: 0, transform: [{ translateY: -8 }] });
const SALIDA_PILDORAS = FadeOut.duration(160).easing(EASE);

/** Lo que la neblina baja de más, además de su cola normal */
const EXTRA_NEBLINA = 4;
/**
 * Velo del color de fondo en muchas capas: muy blanco desde arriba hasta el inicio de las
 * píldoras (de `OPACIDAD_ARRIBA` a `OPACIDAD_PILDORAS`, apenas baja) y de ahí se desvanece a
 * nada, con una curva que arranca y termina despacio (sin escalones ni final recto)
 */
const OPACIDAD_ARRIBA = 0.6;
const OPACIDAD_PILDORAS = 0.45;
const CAPAS_VELO = 32;
/** `inicioPildoras`: dónde empiezan las píldoras, como fracción del alto del velo */
function veloPorCapas(rgb: string, inicioPildoras: number) {
  const colores: string[] = [];
  const posiciones: number[] = [];
  const curva = (t: number) => t * t * (3 - 2 * t);
  // Tramo de arriba: casi igual de blanco hasta las píldoras
  for (let i = 0; i < CAPAS_VELO; i++) {
    const t = i / CAPAS_VELO;
    const opacidad =
      OPACIDAD_ARRIBA - (OPACIDAD_ARRIBA - OPACIDAD_PILDORAS) * curva(t);
    colores.push(`rgba(${rgb},${opacidad.toFixed(3)})`);
    posiciones.push(inicioPildoras * t);
  }
  // Desde las píldoras: se desvanece hasta nada
  for (let i = 0; i <= CAPAS_VELO; i++) {
    const t = i / CAPAS_VELO;
    const opacidad = OPACIDAD_PILDORAS * (1 - curva(t));
    colores.push(`rgba(${rgb},${opacidad.toFixed(3)})`);
    posiciones.push(inicioPildoras + (1 - inicioPildoras) * t);
  }
  return {
    colores: colores as unknown as readonly [string, string, ...string[]],
    posiciones: posiciones as unknown as readonly [number, number, ...number[]],
  };
}

/** El mismo degradado de la máscara, como `mask-image` de CSS (solo web) */
function mascaraWeb(opaca: number, fin: number) {
  return {
    maskImage: `linear-gradient(to bottom, #000 0%, #000 ${opaca * 100}%, transparent ${fin * 100}%)`,
  } as object;
}

// Sus tipos son de una versión anterior de React (componente de clase): mismo componente, tipado
const MaskedView =
  MaskedViewOriginal as unknown as ComponentType<MaskedViewProps>;

/** En web `MaskedView` no recorta (dibuja la máscara negra encima): ahí va una máscara CSS */
const EN_WEB = Platform.OS === "web";
/**
 * Intensidad de cada capa de desenfoque (arriba se suman todas: la hora y el logo). En web la
 * misma intensidad desenfoca mucho menos, así que lleva más
 */
const INTENSIDAD_CAPA = EN_WEB ? 18 : 6;
/**
 * Capas de desenfoque apiladas, de la más larga a la más corta (fracciones del alto):
 * cada una es completa hasta `opaca` y se desvanece hasta `fin`. Arriba se juntan todas
 * (más borroso) y hacia abajo van quedando menos, así el desenfoque baja por capas
 */
const CAPAS_DESENFOQUE = [
  { opaca: 0.7, fin: 1 },
  { opaca: 0.52, fin: 0.82 },
  { opaca: 0.34, fin: 0.64 },
  { opaca: 0.16, fin: 0.46 },
] as const;
/** Debajo de las píldoras, lo que baja el desvanecido del desenfoque (nada: termina en ellas) */
const COLA_DESENFOQUE = 0;

const LOGO_BLANCO = require("@/assets/images/logos-reloop/reloop-logo.png");
const LOGO_OSCURO = require("@/assets/images/logos-reloop/logoo.png");
const COLOR_SOBRE_FOTO = "#FFFFFF";
const COLOR_ICONO_CLARO = "#23242C";
/** Scroll en el que la cabecera pasa de oscuro a blanco al terminar la zona clara */
const TRAMO_ZONA = 24;
const LADO_BOTON = 44;

/**
 * Dos versiones de lo mismo (sobre la foto del anuncio y sobre el fondo) que se cruzan con
 * `fondo` (0 sobre la foto, 1 sobre el fondo), en el hilo de UI y sin redibujar.
 */
function Cruce({
  fondo,
  sobreFoto,
  sobreFondo,
}: {
  fondo: SharedValue<number>;
  sobreFoto: ReactNode;
  sobreFondo: ReactNode;
}) {
  const estiloFoto = useAnimatedStyle(() => ({ opacity: 1 - fondo.get() }));
  const estiloFondo = useAnimatedStyle(() => ({ opacity: fondo.get() }));
  return (
    <>
      <Animated.View style={[styles.cruce, estiloFoto]}>
        {sobreFoto}
      </Animated.View>
      <Animated.View style={[styles.cruce, estiloFondo]}>
        {sobreFondo}
      </Animated.View>
    </>
  );
}

/**
 * La fila de arriba: la búsqueda (lleva al módulo de búsqueda), el logo al centro y la
 * campana. En tema claro: blanco sobre el anuncio, oscuro sobre las categorías y la primera
 * tarjeta grande, y blanco otra vez sobre las publicaciones (en tema oscuro, siempre blanco).
 */
const BarraLogo = memo(function BarraLogo({
  onBuscar,
  fondo,
}: {
  onBuscar: () => void;
  /** 0 en blanco, 1 en oscuro (ver `oscuro` en `CabeceraInicio`) */
  fondo: SharedValue<number>;
}) {
  const { isDark } = useAppTheme();
  const estilos = useEstilosInicio();
  const { openNotifications } = useNavegacion();
  const { unreadCount } = useNotifications();
  const colorFondo = isDark ? COLOR_SOBRE_FOTO : COLOR_ICONO_CLARO;
  const Campana =
    unreadCount > 0 ? IconoNotificacionRellena : IconoNotificacion;

  return (
    <View style={styles.barra}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={ETIQUETA_BUSQUEDA}
        onPress={onBuscar}
        scaleTo={0.9}
        hitSlop={6}
        style={styles.boton}
      >
        <Cruce
          fondo={fondo}
          sobreFoto={
            <IconoBusqueda
              size={25}
              color={COLOR_SOBRE_FOTO}
              grosorExtra={0.6}
            />
          }
          sobreFondo={
            <IconoBusqueda size={25} color={colorFondo} grosorExtra={0.6} />
          }
        />
      </PressableScale>

      <View style={estilos.logo}>
        <Cruce
          fondo={fondo}
          sobreFoto={
            <Image
              accessibilityLabel="Logo ReLoop"
              source={LOGO_BLANCO}
              contentFit="contain"
              style={estilos.logo}
            />
          }
          sobreFondo={
            <Image
              source={isDark ? LOGO_BLANCO : LOGO_OSCURO}
              contentFit="contain"
              style={estilos.logo}
            />
          }
        />
      </View>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={
          unreadCount > 0
            ? `Notificaciones, ${unreadCount} sin leer`
            : "Notificaciones"
        }
        onPress={openNotifications}
        scaleTo={0.9}
        hitSlop={6}
        style={styles.boton}
      >
        <Cruce
          fondo={fondo}
          sobreFoto={<Campana size={26} color={COLOR_SOBRE_FOTO} />}
          sobreFondo={<Campana size={26} color={colorFondo} />}
        />
        {unreadCount > 0 ? (
          <View style={styles.contador}>
            <Text style={styles.contadorTexto}>
              {unreadBadgeLabel(unreadCount)}
            </Text>
          </View>
        ) : null}
      </PressableScale>
    </View>
  );
});

/**
 * Lo fijo de arriba del inicio: la fila del logo y los botones y, debajo, las categorías en
 * píldoras (apagadas por ahora con `PILDORAS_ACTIVAS`). Al hacer scroll, lo que pasa por detrás
 * se ve borroso con un velo blanco encima (en Android, solo la neblina de color).
 */
export const CabeceraInicio = memo(function CabeceraInicio({
  scrollY,
  arrastre,
  arriba,
  umbralPildoras,
  finZonaClara,
  activeCategory,
  onToggleCategory,
  onBuscar,
}: {
  scrollY: SharedValue<number>;
  /** 1 mientras el dedo o su inercia mueven la lista (los saltos por filtrar no cuentan) */
  arrastre: SharedValue<number>;
  /** Alto de la barra de estado: todo va debajo de ella */
  arriba: number;
  /** Scroll desde el que salen las píldoras (ya pasaron las categorías cuadradas); 0 sin medir */
  umbralPildoras: SharedValue<number>;
  /** Scroll donde termina la zona clara (categorías y primera tarjeta grande); 0 sin medir */
  finZonaClara: SharedValue<number>;
  activeCategory: CategoryId | null;
  onToggleCategory: (category: CategoryId) => void;
  onBuscar: () => void;
}) {
  const { isDark } = useAppTheme();
  const altoFijo = arriba + ALTO_FIJO;
  const altoNeblina = altoFijo + COLA_NEBLINA + EXTRA_NEBLINA;
  const velo = useMemo(
    () =>
      veloPorCapas(
        isDark ? "22,22,22" : "252,252,252",
        (arriba + ALTO_CABECERA) / (altoFijo + COLA_DESENFOQUE),
      ),
    [isDark, arriba, altoFijo],
  );

  // Las píldoras salen al bajar, ya pasadas las categorías cuadradas de la lista, y se
  // esconden al hacer scroll hacia arriba (o al regresar hasta las categorías).
  // Solo avisa a React cuando cambia, nunca en cada cuadro del scroll
  const [conPildoras, setConPildoras] = useState(false);
  const pildoras = useSharedValue(0);
  // Dónde cambió de dirección el scroll por última vez, y hacia dónde va (1 abajo, -1 arriba)
  const giro = useSharedValue(0);
  const direccion = useSharedValue(1);
  // 1 tras elegir una categoría en las píldoras: se quedan a la vista aunque la lista cambie
  // de alto (y el scroll brinque) hasta que la persona haga scroll hacia arriba
  const fijadas = useSharedValue(0);
  // La dirección cambia solo después de moverse `UMBRAL_DIRECCION` en el otro sentido (un
  // temblor del dedo no hace que aparezcan y se escondan) y solo si lo mueve la persona: el
  // salto del scroll al filtrar no cuenta como subir
  useAnimatedReaction(
    () => scrollY.get(),
    (y) => {
      if (arrastre.get() !== 1) {
        giro.set(y);
        return;
      }
      const desde = giro.get();
      if (direccion.get() === 1) {
        if (y > desde) giro.set(y);
        else if (desde - y > UMBRAL_DIRECCION) {
          direccion.set(-1);
          giro.set(y);
          fijadas.set(0);
        }
      } else if (y < desde) giro.set(y);
      else if (y - desde > UMBRAL_DIRECCION) {
        direccion.set(1);
        giro.set(y);
      }
    },
  );
  useAnimatedReaction(
    () =>
      PILDORAS_ACTIVAS &&
      (fijadas.get() === 1 ||
        (umbralPildoras.get() > 0 &&
          scrollY.get() > umbralPildoras.get() &&
          direccion.get() === 1)),
    (mostrar, antes) => {
      if (mostrar === antes) return;
      pildoras.set(
        withTiming(mostrar ? 1 : 0, { duration: 220, easing: EASE }),
      );
      scheduleOnRN(setConPildoras, mostrar);
    },
  );

  // Elegir una categoría desde las píldoras las deja fijas (no se esconden por el cambio de
  // la lista); solo un scroll hacia arriba las vuelve a esconder
  const alElegirCategoria = useCallback(
    (category: CategoryId) => {
      fijadas.set(1);
      direccion.set(1);
      onToggleCategory(category);
    },
    [fijadas, direccion, onToggleCategory],
  );

  // Sin píldoras, la neblina sube pero no del todo: baja `BAJO_SIN_PILDORAS` más que la
  // cabecera para que se sienta. Con píldoras termina en el borde de abajo de ellas
  // 0 arriba del todo (la cabecera va sobre el anuncio, en blanco); al hacer scroll aparece
  // la neblina y la cabecera pasa a oscuro
  const fondo = useDerivedValue(() =>
    Math.min(Math.max(scrollY.get() / TRAMO_NEBLINA, 0), 1),
  );
  // Tema claro: 1 (oscuro) sobre las categorías y la primera tarjeta grande; al pasarlas,
  // sobre las publicaciones, vuelve a 0 (blanco). Cambia cuando el final de la zona pasa por
  // la mitad de la barra del logo. La parte oscura entra con `fondo`
  const oscuro = useDerivedValue(() => {
    const fin = finZonaClara.get();
    if (fin <= 0) return fondo.get();
    const salida = Math.min(
      Math.max(
        (scrollY.get() - (fin - ALTO_CABECERA / 2 - TRAMO_ZONA / 2)) /
          TRAMO_ZONA,
        0,
      ),
      1,
    );
    return fondo.get() * (1 - salida);
  });
  // Barra de estado en blanco sobre el anuncio (en tema claro); al pasarlo, o al salir del
  // inicio, vuelve a la de siempre. Solo avisa a React cuando cruza la mitad
  const [sobreFondo, setSobreFondo] = useState(false);
  useAnimatedReaction(
    () => oscuro.get() > 0.5,
    (ahora, antes) => {
      if (ahora !== antes) scheduleOnRN(setSobreFondo, ahora);
    },
  );
  useFocusEffect(
    useCallback(() => {
      if (isDark) return;
      setStatusBarStyle(sobreFondo ? "dark" : "light");
      return () => setStatusBarStyle("dark");
    }, [isDark, sobreFondo]),
  );

  // La neblina solo existe mientras hay scroll: en iOS el desenfoque (UIVisualEffectView) no
  // respeta la opacidad 0 de la capa que lo contiene y se veía borroso sobre el anuncio sin
  // haber hecho scroll. Solo avisa a React al aparecer o irse, no en cada cuadro
  const [conNeblina, setConNeblina] = useState(false);
  useAnimatedReaction(
    () => fondo.get() > 0,
    (ahora, antes) => {
      if (ahora !== antes) scheduleOnRN(setConNeblina, ahora);
    },
  );

  const estiloNeblina = useAnimatedStyle(() => ({
    opacity: fondo.get(),
    transform: [
      {
        translateY:
          -(1 - pildoras.get()) * (ALTO_FILA_PILDORAS - BAJO_SIN_PILDORAS),
      },
    ],
  }));

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.neblina, { height: altoNeblina }, estiloNeblina]}
      >
        {!conNeblina ? null : CON_DESENFOQUE ? (
          <>
            {/* Desenfoque por capas: cada una con su máscara en degradado, más cortas
                conforme se apilan, así es más fuerte arriba y se desvanece hacia abajo */}
            {CAPAS_DESENFOQUE.map(({ opaca, fin }) =>
              EN_WEB ? (
                <BlurView
                  key={fin}
                  intensity={INTENSIDAD_CAPA}
                  tint={isDark ? "dark" : "light"}
                  style={[
                    styles.capaDesenfoque,
                    { height: altoFijo + COLA_DESENFOQUE },
                    mascaraWeb(opaca, fin),
                  ]}
                />
              ) : (
                <MaskedView
                  key={fin}
                  style={[
                    styles.capaDesenfoque,
                    { height: altoFijo + COLA_DESENFOQUE },
                  ]}
                  maskElement={
                    <LinearGradient
                      colors={["#000000", "#000000", "rgba(0,0,0,0)"]}
                      locations={[0, opaca, fin]}
                      style={StyleSheet.absoluteFill}
                    />
                  }
                >
                  <BlurView
                    intensity={INTENSIDAD_CAPA}
                    tint={isDark ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                  />
                </MaskedView>
              ),
            )}
            {/* Velo blanco por capas: más fuerte en la hora y se desvanece muy gradual hasta
                nada debajo de las píldoras, sin que se note ninguna línea */}
            <LinearGradient
              colors={velo.colores}
              locations={velo.posiciones}
              style={[
                styles.capaDesenfoque,
                { height: altoFijo + COLA_DESENFOQUE },
              ]}
            />
          </>
        ) : (
          // Tapa casi por completo hasta las píldoras y de ahí se desvanece
          <Neblina
            style={StyleSheet.absoluteFill}
            corte={(altoFijo - ALTO_FILA_PILDORAS / 2) / altoNeblina}
          />
        )}
      </Animated.View>
      <View pointerEvents="box-none" style={[styles.capa, { top: arriba }]}>
        <View style={styles.cabecera}>
          <BarraLogo onBuscar={onBuscar} fondo={oscuro} />
        </View>
        {conPildoras ? (
          <Animated.View entering={ENTRADA_PILDORAS} exiting={SALIDA_PILDORAS}>
            <FilaPildoras>
              {CATEGORIES.map((category) => (
                <PildoraOpcion
                  key={category.id}
                  valor={category.id}
                  etiqueta={category.label}
                  icono={CATEGORY_IMAGES_CRISTAL[category.id]}
                  seleccionado={activeCategory === category.id}
                  isDark={isDark}
                  onPress={alElegirCategoria}
                />
              ))}
            </FilaPildoras>
          </Animated.View>
        ) : null}
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  barra: {
    width: "100%",
    height: ALTO_CABECERA,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  boton: {
    width: LADO_BOTON,
    height: LADO_BOTON,
    alignItems: "center",
    justifyContent: "center",
  },
  cruce: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  contador: {
    position: "absolute",
    top: 4,
    right: 3,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: "#FF3366",
    alignItems: "center",
    justifyContent: "center",
  },
  contadorTexto: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  capa: { position: "absolute", left: 0, right: 0 },
  // La cabecera con el mismo ancho y márgenes que la lista del inicio
  cabecera: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    // Botones y logo un poco más arriba, sin mover lo que va debajo (las píldoras)
    transform: [{ translateY: -4 }],
  },
  // Del borde de arriba de la pantalla hasta un poco más abajo de las píldoras
  neblina: { position: "absolute", top: 0, left: 0, right: 0 },
  capaDesenfoque: { position: "absolute", top: 0, left: 0, right: 0 },
});
